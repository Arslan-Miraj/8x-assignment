import { mkdirSync } from 'node:fs';
import { type INestApplication } from '@nestjs/common';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { uploadsDirectory } from './uploads/uploads.service.js';

export function configureApp(app: INestApplication) {
  mkdirSync(uploadsDirectory, { recursive: true });
  (app as NestExpressApplication).useStaticAssets(uploadsDirectory, { prefix: '/uploads/' });
  app.enableCors({
    origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
  });
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('Shopfront API')
    .setDescription('Seller and public storefront API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
}
