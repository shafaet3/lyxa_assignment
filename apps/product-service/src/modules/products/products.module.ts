import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { buildSchema } from '@typegoose/typegoose';
import { AuthModule } from '../auth/auth.module';
import { Product } from './schemas/product.schema';
import { ProductsEventsController } from './products-events.controller';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      {
        name: Product.name,
        schema: buildSchema(Product),
      },
    ]),
  ],
  controllers: [ProductsController, ProductsEventsController],
  providers: [ProductsService],
})
export class ProductsModule {}
