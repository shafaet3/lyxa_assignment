import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { RmqPatterns } from '../../common/rmq.patterns';

type UserCreatedEvent = {
  userId: string;
  email: string;
  role: string;
  name: string;
  createdAt: string;
};

@Controller()
export class ProductsEventsController {
  private readonly logger = new Logger(ProductsEventsController.name);

  @EventPattern(RmqPatterns.USER_CREATED)
  handleUserCreated(@Payload() event: UserCreatedEvent): void {
    this.logger.log(
      `Received ${RmqPatterns.USER_CREATED} for userId=${event.userId} email=${event.email}`,
    );
  }
}
