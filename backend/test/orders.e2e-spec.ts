import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { registerSeller } from './register-seller.js';

describe('Orders (e2e)', () => {
  let app: INestApplication<App>;
  const suffix = `${Date.now()}@orders-test.shopfront`;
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

  afterAll(async () => {
    const prisma = app.get(PrismaService);
    await prisma.orderItem.deleteMany({
      where: { order: { store: { user: { email: { endsWith: suffix } } } } },
    });
    await prisma.order.deleteMany({
      where: { store: { user: { email: { endsWith: suffix } } } },
    });
    await prisma.store.deleteMany({ where: { user: { email: { endsWith: suffix } } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: suffix } } });
    await app.close();
  });

  it('lists, filters, and updates only the signed-in seller orders', async () => {
    const ownerToken = await register(ownerEmail, 'Ayesha');
    const otherToken = await register(otherEmail, 'Hina');
    const prisma = app.get(PrismaService);
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: ownerEmail } });
    const other = await prisma.user.findUniqueOrThrow({ where: { email: otherEmail } });
    const ownerStore = await prisma.store.create({
      data: { userId: owner.id, name: 'Ayesha Atelier', slug: `ayesha-${Date.now()}` },
    });
    const otherStore = await prisma.store.create({
      data: { userId: other.id, name: 'Hina House', slug: `hina-${Date.now()}` },
    });
    const owned = await createOrder(prisma, ownerStore.id, '1001', 'new');
    await createOrder(prisma, ownerStore.id, '1002', 'preparing');
    const foreign = await createOrder(prisma, otherStore.id, '1001', 'new');

    const list = await request(app.getHttpServer())
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(list.body.total).toBe(2);
    expect(list.body.items.map((item: { orderNumber: string }) => item.orderNumber).sort()).toEqual([
      '1001',
      '1002',
    ]);
    expect(list.body.items[0].items).toBeUndefined();

    const filtered = await request(app.getHttpServer())
      .get('/api/v1/orders?status=preparing')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(filtered.body.total).toBe(1);
    expect(filtered.body.items[0].orderNumber).toBe('1002');

    const detail = await request(app.getHttpServer())
      .get(`/api/v1/orders/${owned.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect(detail.body.customerName).toBe('Sana');
    expect(detail.body.deliveryAddress).toBe('12 Mall Road, Lahore');
    expect(detail.body.paymentMethod).toBe('Cash on Delivery');
    expect(detail.body.items).toHaveLength(1);

    await request(app.getHttpServer())
      .get(`/api/v1/orders/${foreign.id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${owned.id}/status`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ status: 'preparing' })
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/orders/${owned.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'delivered' })
      .expect(409);

    const preparing = await request(app.getHttpServer())
      .patch(`/api/v1/orders/${owned.id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'preparing' })
      .expect(200);

    expect(preparing.body.status).toBe('preparing');

    await request(app.getHttpServer()).get('/api/v1/orders').expect(401);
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

function createOrder(
  prisma: PrismaService,
  storeId: string,
  orderNumber: string,
  status: 'new' | 'preparing',
) {
  return prisma.order.create({
    data: {
      storeId,
      orderNumber,
      customerName: 'Sana',
      customerPhone: '03001234567',
      deliveryAddress: '12 Mall Road, Lahore',
      subtotal: '1500.00',
      total: '1500.00',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'unpaid',
      status,
      items: {
        create: {
          productId: 'product-1',
          productName: 'Linen shirt',
          variantDescription: 'M / Sand',
          unitPrice: '1500.00',
          quantity: 1,
          subtotal: '1500.00',
        },
      },
    },
  });
}
