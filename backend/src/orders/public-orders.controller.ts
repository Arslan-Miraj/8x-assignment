import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service.js';
import { placeOrderSchema, type PlaceOrderInput } from './orders.schemas.js';

@ApiTags('orders')
@Public()
@Controller('public')
export class PublicOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('orders')
  place(@Body({ schema: placeOrderSchema }) body: PlaceOrderInput) {
    return this.orders.place(body);
  }
}
