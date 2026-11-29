import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { loginAs } from './helpers.js';

vi.mock('../src/config/cloudinary.js', () => ({
  uploadImage: vi.fn(),
  deleteImage: vi.fn(),
}));

const app = createApp();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('/api/categories', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/categories')).status).toBe(401);
  });

  it('lets a cashier list but not create', async () => {
    const { token } = await loginAs(app, 'cashier');
    await Category.create({ name: 'Pens' });
    const list = await request(app).get('/api/categories').set(auth(token));
    expect(list.status).toBe(200);
    expect(list.body.categories).toHaveLength(1);
    expect(list.body.categories[0]).toMatchObject({ id: expect.any(String), name: 'Pens' });

    const create = await request(app).post('/api/categories').set(auth(token)).send({ name: 'X' });
    expect(create.status).toBe(403);
  });

  it('admin creates, updates and deletes a category', async () => {
    const { token } = await loginAs(app, 'admin');
    const created = await request(app)
      .post('/api/categories')
      .set(auth(token))
      .send({ name: '  Notebooks ', description: 'Ruled and plain' });
    expect(created.status).toBe(201);
    expect(created.body.category).toMatchObject({ name: 'Notebooks', description: 'Ruled and plain' });
    const id = created.body.category.id as string;

    const updated = await request(app)
      .patch(`/api/categories/${id}`)
      .set(auth(token))
      .send({ name: 'Books' });
    expect(updated.status).toBe(200);
    expect(updated.body.category.name).toBe('Books');

    const del = await request(app).delete(`/api/categories/${id}`).set(auth(token));
    expect(del.status).toBe(204);
    expect(await Category.countDocuments()).toBe(0);
  });

  it('validates input and rejects duplicate names', async () => {
    const { token } = await loginAs(app, 'admin');
    expect((await request(app).post('/api/categories').set(auth(token)).send({})).status).toBe(400);
    expect(
      (await request(app).patch('/api/categories/not-an-id').set(auth(token)).send({ name: 'A' }))
        .status,
    ).toBe(400);

    await request(app).post('/api/categories').set(auth(token)).send({ name: 'Pens' });
    const dup = await request(app).post('/api/categories').set(auth(token)).send({ name: 'Pens' });
    expect(dup.status).toBe(409);
  });

  it('returns 404 for a missing category', async () => {
    const { token } = await loginAs(app, 'admin');
    const res = await request(app)
      .delete('/api/categories/507f1f77bcf86cd799439011')
      .set(auth(token));
    expect(res.status).toBe(404);
  });

  it('returns 409 when deleting a category in use', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await Category.create({ name: 'Pens' });
    await Product.create({ name: 'Blue pen', sku: 'PEN-1', category: cat._id, price: 5000 });
    const res = await request(app).delete(`/api/categories/${cat.id}`).set(auth(token));
    expect(res.status).toBe(409);
    expect(await Category.countDocuments()).toBe(1);
  });
});
