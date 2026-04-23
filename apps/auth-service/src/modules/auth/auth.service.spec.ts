import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../users/schemas/user.schema';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      createUser: jest.fn(),
      updateRefreshTokenHash: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    jwtService = {
      signAsync: jest.fn(),
      verifyAsync: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      get: jest.fn((key: string, defaultValue?: unknown) => {
        const defaults: Record<string, unknown> = {
          JWT_ACCESS_SECRET: 'access-secret',
          JWT_REFRESH_SECRET: 'refresh-secret',
          JWT_ACCESS_EXPIRES_IN: '15m',
          JWT_REFRESH_EXPIRES_IN: '7d',
          BCRYPT_SALT_ROUNDS: '10',
        };
        return defaults[key] ?? defaultValue;
      }),
    } as unknown as jest.Mocked<ConfigService>;

    const eventsClient = {
      emit: jest.fn(() => ({
        subscribe: jest.fn(),
      })),
    } as unknown as ClientProxy;

    authService = new AuthService(usersService, jwtService, configService, eventsClient);
  });

  it('refreshes token pair when refresh token is valid', async () => {
    const refreshToken = 'valid-refresh-token';
    const existingHash = await bcrypt.hash(refreshToken, 10);
    const user = {
      _id: { toString: () => 'user-1' },
      email: 'user@example.com',
      role: UserRole.USER,
      refreshTokenHash: existingHash,
    };

    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
      role: UserRole.USER,
    });
    usersService.findById.mockResolvedValue(user as never);
    jwtService.signAsync
      .mockResolvedValueOnce('new-access-token')
      .mockResolvedValueOnce('new-refresh-token');

    const result = await authService.refreshTokens({ refreshToken });

    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-refresh-token');
    expect(result.userId).toBe('user-1');
    expect(usersService.updateRefreshTokenHash).toHaveBeenCalledWith(
      'user-1',
      expect.any(String),
    );
  });

  it('throws unauthorized when refresh token is invalid', async () => {
    const refreshToken = 'wrong-token';
    const user = {
      _id: { toString: () => 'user-1' },
      email: 'user@example.com',
      role: UserRole.USER,
      refreshTokenHash: await bcrypt.hash('another-token', 10),
    };

    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
      role: UserRole.USER,
    });
    usersService.findById.mockResolvedValue(user as never);

    await expect(authService.refreshTokens({ refreshToken })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('returns valid false for malformed access token', async () => {
    const result = await authService.validateAccessToken('');
    expect(result).toEqual({ valid: false });
    expect(jwtService.verifyAsync).not.toHaveBeenCalled();
  });
});
