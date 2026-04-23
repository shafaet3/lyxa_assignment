import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices';
import type { StringValue } from 'ms';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { User } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { JwtPayload } from './types/jwt-payload.type';
import { RABBITMQ_EVENTS_CLIENT } from './auth.constants';
import { RmqPatterns } from './rmq.patterns';

type JwtTokens = {
  accessToken: string;
  refreshToken: string;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(RABBITMQ_EVENTS_CLIENT)
    private readonly eventsClient: ClientProxy,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const existingUser = await this.usersService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await this.hashValue(registerDto.password);
    let user: User;
    try {
      user = await this.usersService.createUser({
        name: registerDto.name,
        email: registerDto.email,
        passwordHash,
        role: registerDto.role,
      });
    } catch (error) {
      if (this.isDuplicateEmailError(error)) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }

    const tokens = await this.generateTokens(user);
    await this.usersService.updateRefreshTokenHash(
      this.extractUserId(user),
      await this.hashValue(tokens.refreshToken),
    );
    this.publishUserCreatedEvent(user);

    return this.buildAuthResponse(user, tokens);
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);
    await this.usersService.updateRefreshTokenHash(
      this.extractUserId(user),
      await this.hashValue(tokens.refreshToken),
    );

    return this.buildAuthResponse(user, tokens);
  }

  async refreshTokens(
    refreshTokenDto: RefreshTokenDto,
  ): Promise<AuthResponseDto> {
    const payload = await this.verifyRefreshToken(refreshTokenDto.refreshToken);
    const user = await this.usersService.findById(payload.sub);

    if (!user?.refreshTokenHash) {
      throw new UnauthorizedException('Refresh session not found');
    }

    const isRefreshTokenValid = await bcrypt.compare(
      refreshTokenDto.refreshToken,
      user.refreshTokenHash,
    );
    if (!isRefreshTokenValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = await this.generateTokens(user);
    await this.usersService.updateRefreshTokenHash(
      this.extractUserId(user),
      await this.hashValue(tokens.refreshToken),
    );

    return this.buildAuthResponse(user, tokens);
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.usersService.updateRefreshTokenHash(userId, null);
    return { message: 'Logged out successfully' };
  }

  async validateAccessToken(token: string) {
    if (!token || typeof token !== 'string') {
      return { valid: false };
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>(
          'JWT_ACCESS_SECRET',
          'access-secret',
        ),
      });

      return {
        valid: true,
        userId: payload.sub,
        email: payload.email,
        role: payload.role,
      };
    } catch {
      return { valid: false };
    }
  }

  private async generateTokens(user: User): Promise<JwtTokens> {
    const userId = this.extractUserId(user);
    const payload: JwtPayload = {
      sub: userId,
      email: user.email,
      role: user.role,
    };

    const accessSecret = this.configService.get<string>(
      'JWT_ACCESS_SECRET',
      'access-secret',
    );
    const refreshSecret = this.configService.get<string>(
      'JWT_REFRESH_SECRET',
      'refresh-secret',
    );

    const accessExpiresIn = this.configService.get<string>(
      'JWT_ACCESS_EXPIRES_IN',
      '15m',
    );
    const refreshExpiresIn = this.configService.get<string>(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn as StringValue,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn as StringValue,
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async verifyRefreshToken(token: string): Promise<JwtPayload> {
    try {
      return await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>(
          'JWT_REFRESH_SECRET',
          'refresh-secret',
        ),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async hashValue(value: string): Promise<string> {
    const saltRoundsValue = this.configService.get<string>(
      'BCRYPT_SALT_ROUNDS',
      '10',
    );
    const saltRounds = Number.parseInt(saltRoundsValue, 10);
    if (Number.isNaN(saltRounds) || saltRounds < 4) {
      throw new BadRequestException('Invalid BCRYPT_SALT_ROUNDS configuration');
    }
    return bcrypt.hash(value, saltRounds);
  }

  private buildAuthResponse(user: User, tokens: JwtTokens): AuthResponseDto {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      userId: this.extractUserId(user),
      email: user.email,
      role: user.role,
    };
  }

  private extractUserId(user: User): string {
    return (user as User & { _id: { toString(): string } })._id.toString();
  }

  private isDuplicateEmailError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    );
  }

  private publishUserCreatedEvent(user: User): void {
    const payload = {
      userId: this.extractUserId(user),
      email: user.email,
      role: user.role,
      name: user.name,
      createdAt: new Date().toISOString(),
    };

    this.eventsClient.emit(RmqPatterns.USER_CREATED, payload).subscribe({
      error: (error: unknown) => {
        this.logger.warn(
          `Failed to publish ${RmqPatterns.USER_CREATED}: ${String(error)}`,
        );
      },
    });
  }
}
