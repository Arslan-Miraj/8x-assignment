import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { AnalyticsService } from './analytics.service.js';
import { analyticsQuerySchema, type AnalyticsQuery } from './analytics.schemas.js';

@ApiTags('analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get()
  get(@CurrentUser() user: AuthUser, @Query({ schema: analyticsQuerySchema }) query: AnalyticsQuery) {
    return this.analytics.get(user.id, query);
  }
}
