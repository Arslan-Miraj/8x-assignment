import {
  ArgumentsHost,
  Catch,
  Controller,
  ExceptionFilter,
  HttpCode,
  Post,
  Req,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { memoryStorage, MulterError } from 'multer';
import { maxImageBytes } from './image-kind.js';
import { UploadsService } from './uploads.service.js';

type UploadedImage = {
  buffer: Buffer;
  size: number;
};

@Catch(MulterError)
class UploadErrorFilter implements ExceptionFilter {
  catch(error: MulterError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const message =
      error.code === 'LIMIT_FILE_SIZE' ? 'Use an image up to 5 MB.' : 'Choose an image.';
    response.status(400).json({ statusCode: 400, message, error: 'Bad Request' });
  }
}

@ApiTags('uploads')
@Public()
@UseFilters(UploadErrorFilter)
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post()
  @HttpCode(201)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: maxImageBytes },
    }),
  )
  create(@UploadedFile() file: UploadedImage | undefined, @Req() request: Request) {
    return this.uploads.store(file, request);
  }
}
