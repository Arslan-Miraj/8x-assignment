import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PublicStoresController } from './public-stores.controller.js';
import { StoresController } from './stores.controller.js';
import { StoresService } from './stores.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [StoresController, PublicStoresController],
  providers: [StoresService],
})
export class StoresModule {}
