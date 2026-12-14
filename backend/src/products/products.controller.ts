import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { ProductsService } from './products.service.js';
import {
  listProductsQuerySchema,
  productBodySchema,
  productIdSchema,
  type ListProductsQuery,
  type ProductBody,
} from './products.schemas.js';

@ApiTags('products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: listProductsQuerySchema }) query: ListProductsQuery) {
    return this.products.list(user.id, query);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: productBodySchema }) body: ProductBody) {
    return this.products.create(user.id, body);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', { schema: productIdSchema }) id: string) {
    return this.products.get(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: productIdSchema }) id: string,
    @Body({ schema: productBodySchema }) body: ProductBody,
  ) {
    return this.products.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: productIdSchema }) id: string) {
    return this.products.remove(user.id, id);
  }
}
