import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import {
  createRiderSchema,
  riderIdSchema,
  updateRiderSchema,
  type CreateRiderInput,
  type UpdateRiderInput,
} from './riders.schemas.js';
import { RidersService } from './riders.service.js';

@ApiTags('riders')
@ApiBearerAuth()
@Controller('riders')
export class RidersController {
  constructor(private readonly riders: RidersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.riders.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createRiderSchema }) body: CreateRiderInput,
  ) {
    return this.riders.create(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: riderIdSchema }) id: string,
    @Body({ schema: updateRiderSchema }) body: UpdateRiderInput,
  ) {
    return this.riders.update(user.id, id, body);
  }
}
