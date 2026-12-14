import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { registerSeller } from './register-seller.js';

describe('Collections (e2e)', () => {
  let app: INestApplication<App>;
  const suffix = `${Date.now()}@collections-test.shopfront`;
  const ownerEmail = `owner-${suffix}`;
  const otherEmail = `other-${suffix}`;
  const password = 'password123';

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

  const createdIds: string[] = [];

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.collection.deleteMany({
      where: { id: { in: createdIds }, parentId: { not: null } },
    });
    await prisma.collection.deleteMany({ where: { id: { in: createdIds } } });
    await prisma.collection.deleteMany({
      where: { store: { user: { email: { endsWith: suffix } } } },
    });
    await prisma.store.deleteMany({ where: { user: { email: { endsWith: suffix } } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await app.close();
  });

  it('uses the earliest store and hides collections from other stores', async () => {
    await register(ownerEmail, 'Ayesha');
    await register(otherEmail, 'Hina');
    const prisma = app.get(PrismaService);
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: ownerEmail } });
    const other = await prisma.user.findUniqueOrThrow({ where: { email: otherEmail } });
    await prisma.store.create({
      data: { userId: owner.id, name: 'Ayesha Atelier', slug: `ayesha-${Date.now()}` },
    });
    const otherStore = await prisma.store.create({
      data: { userId: other.id, name: 'Hina Studio', slug: `hina-${Date.now()}` },
    });
    const stamp = Date.now().toString(36);
    const parentName = `B${stamp}`;
    const childName = `C${stamp}`;
    const foreign = await prisma.collection.create({
      data: { storeId: otherStore.id, name: `P${stamp}`, slug: `p-${stamp}` },
    });
    createdIds.push(foreign.id);

    const created = await request(app.getHttpServer())
      .post('/api/v1/collections')
      .send({ name: parentName })
      .expect(201);
    createdIds.push(created.body.id);
    expect(created.body.slug).toBe(parentName.toLowerCase());
    expect(created.body.isActive).toBe(true);
    const earliest = await prisma.store.findFirstOrThrow({ orderBy: { createdAt: 'asc' } });
    const stored = await prisma.collection.findUniqueOrThrow({ where: { id: created.body.id } });
    expect(stored.storeId).toBe(earliest.id);

    const child = await request(app.getHttpServer())
      .post('/api/v1/collections')
      .send({ name: childName, parentId: created.body.id })
      .expect(201);
    createdIds.push(child.body.id);

    await request(app.getHttpServer()).post('/api/v1/collections').send({ name: parentName }).expect(409);

    await request(app.getHttpServer())
      .patch(`/api/v1/collections/${created.body.id}`)
      .send({ parentId: child.body.id })
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/api/v1/collections/${foreign.id}`)
      .send({ name: 'Stolen' })
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/collections/${created.body.id}`)
      .send({ parentId: foreign.id })
      .expect(404);

    const list = await request(app.getHttpServer()).get('/api/v1/collections?pageSize=100').expect(200);
    const names = list.body.items.map((item: { name: string }) => item.name);
    expect(names).toContain(parentName);
    expect(names).toContain(childName);
    expect(names).not.toContain(`P${stamp}`);

    await request(app.getHttpServer()).delete(`/api/v1/collections/${created.body.id}`).expect(409);
    await request(app.getHttpServer()).delete(`/api/v1/collections/${child.body.id}`).expect(204);
  });

  async function register(email: string, name: string) {
    const response = await registerSeller(app, app.get(PrismaService), {
      name,
      email,
      password,
    });
    expect(response.status).toBe(201);
    return response.body.accessToken as string;
  }
});
