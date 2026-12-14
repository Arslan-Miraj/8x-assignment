import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { slugSchema } from './stores.schemas.js';
import { StoresService } from './stores.service.js';

@ApiTags('stores')
@Public()
@Controller('public/stores')
export class PublicStoresController {
  constructor(private readonly stores: StoresService) {}

  @Get(':slug')
  get(@Param('slug', { schema: slugSchema }) slug: string) {
    return this.stores.getPublic(slug);
  }
}
