import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Wireless Mouse' })
  @IsString()
  @MaxLength(180)
  title!: string;

  @ApiProperty({ example: 'Ergonomic bluetooth mouse', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiProperty({ example: 25.99 })
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiProperty({ example: 'user_123' })
  @IsString()
  ownerId!: string;
}
