import { Body, Controller, Get, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import {
  createStoreSchema,
  slugAvailabilityQuerySchema,
  updateStoreSchema,
  type CreateStoreInput,
  type SlugAvailabilityQuery,
  type UpdateStoreInput,
} from './stores.schemas.js';
import { StoresService } from './stores.service.js';

@ApiTags('stores')
@ApiBearerAuth()
@Controller('stores')
export class StoresController {
  constructor(private readonly stores: StoresService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createStoreSchema }) body: CreateStoreInput) {
    return this.stores.create(user.id, body);
  }

  @Get('slug-availability')
  slugAvailability(
    @CurrentUser() user: AuthUser,
    @Query({ schema: slugAvailabilityQuerySchema }) query: SlugAvailabilityQuery,
  ) {
    return this.stores.slugAvailable(user.id, query.slug);
  }

  @Get('me')
  getMine(@CurrentUser() user: AuthUser) {
    return this.stores.getMine(user.id);
  }

  @Patch('me')
  update(@CurrentUser() user: AuthUser, @Body({ schema: updateStoreSchema }) body: UpdateStoreInput) {
    return this.stores.update(user.id, body);
  }
}
