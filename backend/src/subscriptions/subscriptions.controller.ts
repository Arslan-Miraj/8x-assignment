import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { selectPlanSchema, type SelectPlanInput } from './subscriptions.schemas.js';
import { SubscriptionsService } from './subscriptions.service.js';

@ApiTags('subscriptions')
@ApiBearerAuth()
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('me')
  getMine(@CurrentUser() user: AuthUser) {
    return this.subscriptions.getMine(user.id);
  }

  @Post('me')
  select(@CurrentUser() user: AuthUser, @Body({ schema: selectPlanSchema }) body: SelectPlanInput) {
    return this.subscriptions.select(user.id, body);
  }
}
