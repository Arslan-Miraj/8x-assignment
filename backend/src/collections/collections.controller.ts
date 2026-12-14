import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { CollectionsService } from './collections.service.js';
import {
  collectionIdSchema,
  createCollectionSchema,
  listCollectionsQuerySchema,
  updateCollectionSchema,
  type CreateCollectionInput,
  type ListCollectionsQuery,
  type UpdateCollectionInput,
} from './collections.schemas.js';

@ApiTags('collections')
@ApiBearerAuth()
@Controller('collections')
export class CollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: listCollectionsQuerySchema }) query: ListCollectionsQuery) {
    return this.collections.list(user.id, query);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createCollectionSchema }) body: CreateCollectionInput) {
    return this.collections.create(user.id, body);
  }

  @Patch(':id')
  update(
    @Param('id', { schema: collectionIdSchema }) id: string,
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateCollectionSchema }) body: UpdateCollectionInput,
  ) {
    return this.collections.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id', { schema: collectionIdSchema }) id: string) {
    return this.collections.remove(user.id, id);
  }
}
