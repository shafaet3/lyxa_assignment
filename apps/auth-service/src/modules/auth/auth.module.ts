import { Module } from '@nestjs/common';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthRmqController } from './auth-rmq.controller';
import { RABBITMQ_EVENTS_CLIENT } from './auth.constants';
import { AuthService } from './auth.service';
import { AccessTokenStrategy } from './strategies/access-token.strategy';

@Module({
  imports: [
    ConfigModule,
    UsersModule,
    JwtModule.register({}),
    PassportModule.register({ defaultStrategy: 'jwt' }),
  ],
  controllers: [AuthController, AuthRmqController],
  providers: [
    AuthService,
    AccessTokenStrategy,
    {
      provide: RABBITMQ_EVENTS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        ClientProxyFactory.create({
          transport: Transport.RMQ,
          options: {
            urls: [
              configService.get<string>(
                'RABBITMQ_URL',
                'amqp://localhost:5672',
              ),
            ],
            queue: configService.get<string>(
              'RABBITMQ_EVENTS_QUEUE',
              'events_queue',
            ),
            queueOptions: { durable: true },
          },
        }),
    },
  ],
})
export class AuthModule {}
