import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { Request } from 'express';
import { imageExtension, maxImageBytes } from './image-kind.js';

export const uploadsDirectory = join(process.cwd(), 'uploads');

type UploadedImage = {
  buffer: Buffer;
  size: number;
};

@Injectable()
export class UploadsService {
  async store(file: UploadedImage | undefined, request: Request) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose an image.');
    }
    if (file.size > maxImageBytes) {
      throw new BadRequestException('Use an image up to 5 MB.');
    }

    const extension = imageExtension(file.buffer);
    if (!extension) {
      throw new BadRequestException('Use a JPEG, PNG, WEBP, or GIF image.');
    }

    const cloudinaryUrl = await this.storeInCloudinary(file.buffer, extension);
    if (cloudinaryUrl) return { imageUrl: cloudinaryUrl };

    await mkdir(uploadsDirectory, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(join(uploadsDirectory, filename), file.buffer);
    return { imageUrl: `${publicOrigin(request)}/uploads/${filename}` };
  }

  private async storeInCloudinary(buffer: Buffer, extension: string) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) return null;

    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHash('sha1')
      .update(`folder=shopfront&timestamp=${timestamp}${apiSecret}`)
      .digest('hex');
    const body = new FormData();
    body.append('file', new Blob([new Uint8Array(buffer)]), `image.${extension}`);
    body.append('folder', 'shopfront');
    body.append('timestamp', String(timestamp));
    body.append('api_key', apiKey);
    body.append('signature', signature);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body,
    });
    if (!response.ok) {
      throw new ServiceUnavailableException('The image could not be saved.');
    }

    const payload: unknown = await response.json();
    if (!payload || typeof payload !== 'object' || !('secure_url' in payload)) {
      throw new ServiceUnavailableException('The image could not be saved.');
    }
    const imageUrl = payload.secure_url;
    if (typeof imageUrl !== 'string' || !imageUrl.startsWith('https://')) {
      throw new ServiceUnavailableException('The image could not be saved.');
    }
    return imageUrl;
  }
}

function publicOrigin(request: Request) {
  const forwarded = request.get('x-forwarded-proto');
  const protocol = forwarded?.split(',')[0]?.trim() || request.protocol;
  return `${protocol}://${request.get('host')}`;
}
