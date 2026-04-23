import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { ReturnModelType } from '@typegoose/typegoose';
import { Product } from './schemas/product.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: ReturnModelType<typeof Product>,
  ) {}

  create(createProductDto: CreateProductDto, ownerId: string) {
    return this.productModel.create({
      ...createProductDto,
      ownerId,
    });
  }

  findAll() {
    return this.productModel.find().sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string) {
    const product = await this.productModel.findById(id).exec();
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    requesterId: string,
  ) {
    const product = await this.findOne(id);

    if (product.ownerId !== requesterId) {
      throw new ForbiddenException(
        'Only the product owner can update this product',
      );
    }

    Object.assign(product, updateProductDto);
    await product.save();
    return product;
  }

  async remove(id: string, requesterId: string) {
    const product = await this.findOne(id);

    if (product.ownerId !== requesterId) {
      throw new ForbiddenException(
        'Only the product owner can delete this product',
      );
    }

    await product.deleteOne();
    return { message: 'Product deleted successfully' };
  }
}
