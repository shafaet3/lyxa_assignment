import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { AUTH_RMQ_CLIENT } from './auth.constants';
import { AuthClientService } from './auth.client.service';
import { RmqAuthGuard } from './guards/rmq-auth.guard';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: AUTH_RMQ_CLIENT,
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
              'RABBITMQ_AUTH_QUEUE',
              'auth_queue',
            ),
            queueOptions: {
              durable: true,
            },
          },
        }),
    },
    AuthClientService,
    RmqAuthGuard,
  ],
  exports: [AuthClientService, RmqAuthGuard],
})
export class AuthModule {}
