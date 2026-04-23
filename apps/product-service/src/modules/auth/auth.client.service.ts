import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { RmqPatterns } from '../../common/rmq.patterns';
import { AUTH_RMQ_CLIENT } from './auth.constants';
import { AuthenticatedUser } from './types/authenticated-user.type';

type ValidateTokenResponse =
  | {
      valid: true;
      userId: string;
      email: string;
      role: string;
    }
  | {
      valid: false;
    };

@Injectable()
export class AuthClientService {
  constructor(
    @Inject(AUTH_RMQ_CLIENT)
    private readonly authRmqClient: ClientProxy,
  ) {}

  async validateToken(token: string): Promise<AuthenticatedUser> {
    const response = await firstValueFrom(
      this.authRmqClient
        .send<ValidateTokenResponse, { token: string }>(
          RmqPatterns.AUTH_VALIDATE_TOKEN,
          {
            token,
          },
        )
        .pipe(timeout(5000)),
    );

    if (!response.valid) {
      throw new UnauthorizedException('Invalid token');
    }

    return {
      userId: response.userId,
      email: response.email,
      role: response.role,
    };
  }
}
