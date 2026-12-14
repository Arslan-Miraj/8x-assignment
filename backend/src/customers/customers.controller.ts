import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import {
  createCustomerSchema,
  customerIdSchema,
  updateCustomerSchema,
  type CreateCustomerInput,
  type UpdateCustomerInput,
} from './customers.schemas.js';
import { CustomersService } from './customers.service.js';

const customerByPhoneQuerySchema = z.strictObject({
  phone: z.string().trim().min(1).max(20),
});

@ApiTags('customers')
@ApiBearerAuth()
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Get('by-phone')
  findByPhone(
    @CurrentUser() user: AuthUser,
    @Query({ schema: customerByPhoneQuerySchema }) query: z.infer<typeof customerByPhoneQuerySchema>,
  ) {
    return this.customers.findByPhone(user.id, query.phone);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.customers.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createCustomerSchema }) body: CreateCustomerInput,
  ) {
    return this.customers.create(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: customerIdSchema }) id: string,
    @Body({ schema: updateCustomerSchema }) body: UpdateCustomerInput,
  ) {
    return this.customers.update(user.id, id, body);
  }
}
