import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CollectionsController } from './collections.controller.js';
import { CollectionsService } from './collections.service.js';
import { PublicCollectionsController } from './public-collections.controller.js';

@Module({
  imports: [PrismaModule],
  controllers: [CollectionsController, PublicCollectionsController],
  providers: [CollectionsService],
})
export class CollectionsModule {}
