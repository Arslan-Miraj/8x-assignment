import { unlink } from 'node:fs/promises';
import { basename } from 'node:path';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { uploadsDirectory } from '../src/uploads/uploads.service.js';
import { registerSeller } from './register-seller.js';

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

describe('Uploads (e2e)', () => {
  let app: INestApplication<App>;
  const suffix = `${Date.now()}@uploads-test.shopfront`;
  const email = `owner-${suffix}`;
  const createdIds: string[] = [];
  let uploadedPath = '';

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.collection.deleteMany({ where: { id: { in: createdIds } } });
    await prisma.collection.deleteMany({ where: { store: { user: { email } } } });
    if (uploadedPath) {
      await unlink(uploadedPath).catch(() => undefined);
    }
    await prisma.store.deleteMany({ where: { user: { email } } });
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('stores an image and rejects a file that is not an image', async () => {
    const uploaded = await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .attach('file', png, 'dot.png')
      .expect(201);
    expect(uploaded.body.imageUrl).toMatch(/^https?:\/\/.+\/uploads\/.+\.png$/);
    uploadedPath = `${uploadsDirectory}/${basename(new URL(uploaded.body.imageUrl).pathname)}`;
    const path = new URL(uploaded.body.imageUrl).pathname;
    await request(app.getHttpServer()).get(path).expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/uploads')
      .attach('file', Buffer.from('hello'), 'note.txt')
      .expect(400);

    await request(app.getHttpServer()).post('/api/v1/uploads').expect(400);

    const registered = await registerSeller(app, app.get(PrismaService), {
      name: 'Ayesha',
      email,
      password: 'password123',
    });
    expect(registered.status).toBe(201);
    const prisma = app.get(PrismaService);
    const owner = await prisma.user.findUniqueOrThrow({ where: { email } });
    await prisma.store.create({
      data: {
        userId: owner.id,
        name: 'Ayesha Atelier',
        businessName: 'Ayesha Atelier',
        category: 'Restaurants',
        slug: `upload-${Date.now()}`,
      },
    });

    const created = await request(app.getHttpServer())
      .post('/api/v1/collections')
      .send({ name: `Img${Date.now().toString(36)}`, imageUrl: uploaded.body.imageUrl })
      .expect(201);
    createdIds.push(created.body.id);
    expect(created.body.imageUrl).toBe(uploaded.body.imageUrl);

    const cleared = await request(app.getHttpServer())
      .patch(`/api/v1/collections/${created.body.id}`)
      .send({ imageUrl: null })
      .expect(200);
    expect(cleared.body.imageUrl).toBeNull();
  });
});
