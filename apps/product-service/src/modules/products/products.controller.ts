import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @ApiOperation({ summary: 'Create product' })
  create(@Body() createProductDto: CreateProductDto) {
    return this.productsService.create(createProductDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all products' })
  findAll() {
    return this.productsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product by id' })
  @ApiParam({ name: 'id', required: true })
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update product (owner only)' })
  @ApiParam({ name: 'id', required: true })
  @ApiHeader({
    name: 'x-user-id',
    required: false,
    description:
      'Temporary owner context for phase 4; replaced by auth token in phase 5',
  })
  update(
    @Param('id') id: string,
    @Body() updateProductDto: UpdateProductDto,
    @Headers('x-user-id') requesterId?: string,
  ) {
    return this.productsService.update(id, updateProductDto, requesterId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete product (owner only)' })
  @ApiParam({ name: 'id', required: true })
  @ApiHeader({
    name: 'x-user-id',
    required: false,
    description:
      'Temporary owner context for phase 4; replaced by auth token in phase 5',
  })
  remove(@Param('id') id: string, @Headers('x-user-id') requesterId?: string) {
    return this.productsService.remove(id, requesterId);
  }
}
