import { ForbiddenException } from '@nestjs/common';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let productsService: ProductsService;

  beforeEach(() => {
    const productModel = {} as never;
    productsService = new ProductsService(productModel);
  });

  it('updates product when requester is owner', async () => {
    const product = {
      ownerId: 'owner-1',
      title: 'Old title',
      save: jest.fn().mockResolvedValue(undefined),
    };

    jest
      .spyOn(productsService, 'findOne')
      .mockResolvedValue(product as never);

    const updated = await productsService.update(
      'product-1',
      { title: 'New title' },
      'owner-1',
    );

    expect(updated.title).toBe('New title');
    expect(product.save).toHaveBeenCalled();
  });

  it('throws forbidden when non-owner tries to update product', async () => {
    const product = {
      ownerId: 'owner-1',
      save: jest.fn(),
    };

    jest
      .spyOn(productsService, 'findOne')
      .mockResolvedValue(product as never);

    await expect(
      productsService.update('product-1', { title: 'New title' }, 'owner-2'),
    ).rejects.toThrow(ForbiddenException);
    expect(product.save).not.toHaveBeenCalled();
  });

  it('throws forbidden when non-owner tries to delete product', async () => {
    const product = {
      ownerId: 'owner-1',
      deleteOne: jest.fn(),
    };

    jest
      .spyOn(productsService, 'findOne')
      .mockResolvedValue(product as never);

    await expect(productsService.remove('product-1', 'owner-2')).rejects.toThrow(
      ForbiddenException,
    );
    expect(product.deleteOne).not.toHaveBeenCalled();
  });
});
