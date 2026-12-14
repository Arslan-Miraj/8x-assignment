import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { slugSchema } from '../stores/stores.schemas.js';
import { CollectionsService } from './collections.service.js';

@ApiTags('collections')
@Public()
@Controller('public/stores')
export class PublicCollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Get(':slug/collections')
  list(@Param('slug', { schema: slugSchema }) slug: string) {
    return this.collections.listPublic(slug);
  }
}
