const request = require('supertest');
const app = require('../src/app');
const { config } = require('../src/config/env');
const { resetDatabase, closeDatabase } = require('../src/db/database');

describe('Production Order Dashboard API', () => {
  let authToken;

  beforeEach(async () => {
    resetDatabase();
    const loginRes = await request(app).post('/api/auth/login').send({
      email: config.demoUser.email,
      password: config.demoUser.password,
    });
    authToken = loginRes.body.token;
  });

  afterAll(() => {
    closeDatabase();
  });

  test('GET /api/health returns service status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('POST /api/auth/login returns JWT for valid credentials and 401 for invalid credentials', async () => {
    const validRes = await request(app).post('/api/auth/login').send({
      email: config.demoUser.email,
      password: config.demoUser.password,
    });

    expect(validRes.status).toBe(200);
    expect(validRes.body.token).toBeTruthy();
    expect(validRes.body.user).toEqual({
      email: config.demoUser.email,
      name: 'Floor Manager',
      role: 'production_manager',
    });

    const invalidRes = await request(app).post('/api/auth/login').send({
      email: config.demoUser.email,
      password: 'WrongPassword!',
    });

    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.error).toBe('Unauthorized');
  });

  test('Protected /api/orders endpoints reject unauthenticated requests with 401', async () => {
    const getRes = await request(app).get('/api/orders');
    expect(getRes.status).toBe(401);

    const postRes = await request(app).post('/api/orders').send({
      productName: 'Test Bearing',
      quantity: 100,
      dueDate: '2027-01-15',
    });
    expect(postRes.status).toBe(401);

    const patchRes = await request(app).patch('/api/orders/1').send({
      status: 'In Progress',
    });
    expect(patchRes.status).toBe(401);
  });

  test('GET /api/orders returns seeded orders with AI priority metadata and supports filtering/pagination', async () => {
    const allRes = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${authToken}`);

    expect(allRes.status).toBe(200);
    expect(Array.isArray(allRes.body.data)).toBe(true);
    expect(allRes.body.data.length).toBe(6);
    expect(allRes.body.meta).toEqual({ total: 6, page: 1, limit: 20 });

    const firstOrder = allRes.body.data[0];
    expect(typeof firstOrder.priorityScore).toBe('number');
    expect(['Critical', 'High', 'Medium', 'Low']).toContain(firstOrder.priorityLevel);
    expect(typeof firstOrder.priorityReason).toBe('string');

    const filteredRes = await request(app)
      .get('/api/orders?status=Pending&page=1&limit=2')
      .set('Authorization', `Bearer ${authToken}`);

    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.length).toBe(2);
    expect(filteredRes.body.meta).toEqual({ total: 3, page: 1, limit: 2 });
    filteredRes.body.data.forEach((order) => {
      expect(order.status).toBe('Pending');
    });
  });

  test('POST /api/orders creates a valid production order (201) and computes priorityScore', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        productName: '  Precision Titanium Turbine Blade  ',
        quantity: 1200,
        dueDate: '2027-02-15',
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      order_code: 'ORD-1007',
      product_name: 'Precision Titanium Turbine Blade',
      quantity: 1200,
      status: 'Pending',
      due_date: '2027-02-15',
    });
    expect(typeof res.body.data.priorityScore).toBe('number');
    expect(res.body.data.priorityScore).toBeGreaterThanOrEqual(0);
    expect(res.body.data.priorityScore).toBeLessThanOrEqual(100);
    expect(res.body.data.priorityReason).toContain('Peak batch size (1200 units)');
  });

  test('POST /api/orders rejects negative/zero quantity, missing productName, and invalid dueDate with 400', async () => {
    const zeroQtyRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        productName: 'Steel Flange',
        quantity: 0,
        dueDate: '2027-01-20',
      });
    expect(zeroQtyRes.status).toBe(400);
    expect(zeroQtyRes.body.error).toBe('Validation Error');

    const negativeQtyRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        productName: 'Steel Flange',
        quantity: -25,
        dueDate: '2027-01-20',
      });
    expect(negativeQtyRes.status).toBe(400);

    const missingNameRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        productName: '   ',
        quantity: 50,
        dueDate: '2027-01-20',
      });
    expect(missingNameRes.status).toBe(400);

    const invalidDateRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        productName: 'Steel Flange',
        quantity: 50,
        dueDate: '2026-02-30',
      });
    expect(invalidDateRes.status).toBe(400);
    expect(invalidDateRes.body.details).toEqual(
      expect.arrayContaining([
        expect.stringContaining('dueDate must be a valid calendar date'),
      ])
    );

    for (const badQty of [['10'], true, '1e2', 1e20]) {
      const badQtyRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productName: 'Steel Flange',
          quantity: badQty,
          dueDate: '2027-01-20',
        });
      expect(badQtyRes.status).toBe(400);
      expect(badQtyRes.body.error).toBe('Validation Error');
    }
  });

  test('PATCH /api/orders/:id updates status (200), cycles if omitted, rejects invalid status (400), and returns 404 for unknown ID', async () => {
    const explicitPatch = await request(app)
      .patch('/api/orders/1')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'In Progress' });

    expect(explicitPatch.status).toBe(200);
    expect(explicitPatch.body.data.status).toBe('In Progress');

    const cyclePatch = await request(app)
      .patch('/api/orders/1')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});

    expect(cyclePatch.status).toBe(200);
    expect(cyclePatch.body.data.status).toBe('Completed');

    const invalidStatusPatch = await request(app)
      .patch('/api/orders/1')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'Cancelled' });

    expect(invalidStatusPatch.status).toBe(400);
    expect(invalidStatusPatch.body.error).toBe('Validation Error');

    const notFoundPatch = await request(app)
      .patch('/api/orders/99999')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ status: 'Completed' });

    expect(notFoundPatch.status).toBe(404);
    expect(notFoundPatch.body.error).toBe('Order not found');
  });
});
