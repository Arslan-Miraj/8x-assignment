import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { OrdersService } from './orders.service.js';
import {
  listOrdersQuerySchema,
  assignRiderSchema,
  createSellerOrderSchema,
  orderIdSchema,
  updateOrderStatusSchema,
  updateDeliveryStatusSchema,
  type ListOrdersQuery,
  type UpdateOrderStatusInput,
  type AssignRiderInput,
  type CreateSellerOrderInput,
  type DeliveryStatus,
} from './orders.schemas.js';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query({ schema: listOrdersQuerySchema }) query: ListOrdersQuery,
  ) {
    return this.orders.list(user.id, query);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createSellerOrderSchema }) body: CreateSellerOrderInput) {
    return this.orders.createForSeller(user.id, body);
  }

  @Get('available-riders')
  availableRiders(@CurrentUser() user: AuthUser) {
    return this.orders.availableRiders(user.id);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ) {
    return this.orders.get(user.id, id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: updateOrderStatusSchema }) body: UpdateOrderStatusInput,
  ) {
    return this.orders.updateStatus(user.id, id, body.status);
  }

  @Patch(':id/rider')
  assignRider(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: assignRiderSchema }) body: AssignRiderInput,
  ) {
    return this.orders.assignRider(user.id, id, body.riderId);
  }

  @Patch(':id/delivery-status')
  updateDeliveryStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: updateDeliveryStatusSchema })
    body: { status: DeliveryStatus },
  ) {
    return this.orders.updateDeliveryStatus(user.id, id, body.status);
  }
}
