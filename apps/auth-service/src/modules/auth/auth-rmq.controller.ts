import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { RmqPatterns } from './rmq.patterns';

type ValidateTokenPayload = {
  token: string;
};

@Controller()
export class AuthRmqController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(RmqPatterns.AUTH_VALIDATE_TOKEN)
  validateToken(@Payload() payload: ValidateTokenPayload) {
    return this.authService.validateAccessToken(payload?.token);
  }
}
