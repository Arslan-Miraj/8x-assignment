import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { slugSchema } from '../stores/stores.schemas.js';
import { productIdSchema } from './products.schemas.js';
import { ProductsService } from './products.service.js';

@ApiTags('products')
@Public()
@Controller('public')
export class PublicProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get('stores/:slug/products')
  list(@Param('slug', { schema: slugSchema }) slug: string) {
    return this.products.listPublic(slug);
  }

  @Get('products/:id')
  get(@Param('id', { schema: productIdSchema }) id: string) {
    return this.products.getPublic(id);
  }
}
