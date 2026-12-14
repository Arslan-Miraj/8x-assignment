import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { registerSeller } from './register-seller.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  const email = `seller-${Date.now()}@auth-test.shopfront`;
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

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.user.deleteMany({ where: { email: { endsWith: '@auth-test.shopfront' } } });
    await app.close();
  });

  it('registers, logs in, and reads the current seller', async () => {
    const registered = await registerSeller(app, app.get(PrismaService), {
      name: 'Ayesha',
      email,
      password,
    });
    expect(registered.status).toBe(201);

    expect(registered.body.user.email).toBe(email);
    expect(registered.body.accessToken).toEqual(expect.any(String));
    expect(registered.body.user.passwordHash).toBeUndefined();

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ name: 'Ayesha', email, password })
      .expect(409);

    const loggedIn = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'wrong-password' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'missing@auth-test.shopfront', password })
      .expect(401);

    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-token')
      .expect(401);

    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loggedIn.body.accessToken}`)
      .expect(200);

    expect(me.body.email).toBe(email);
    expect(me.body.passwordHash).toBeUndefined();
  });
});
