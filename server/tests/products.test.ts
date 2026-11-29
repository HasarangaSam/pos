import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { deleteImage, uploadImage } from '../src/config/cloudinary.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { loginAs } from './helpers.js';

vi.mock('../src/config/cloudinary.js', () => ({
  uploadImage: vi.fn(),
  deleteImage: vi.fn(),
}));

const app = createApp();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

// Smallest valid-looking PNG header; content isn't inspected because Cloudinary is mocked.
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

let uploadCount = 0;
beforeEach(() => {
  vi.mocked(uploadImage).mockReset();
  vi.mocked(deleteImage).mockReset();
  uploadCount = 0;
  vi.mocked(uploadImage).mockImplementation(async () => {
    uploadCount += 1;
    return { url: `https://res.cloudinary.com/test/img${uploadCount}.png`, publicId: `pos/products/img${uploadCount}` };
  });
  vi.mocked(deleteImage).mockResolvedValue(undefined);
});

async function makeCategory(name = 'Pens') {
  return Category.create({ name });
}

describe('/api/products guards', () => {
  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/products')).status).toBe(401);
  });

  it('returns 403 when a cashier creates a product', async () => {
    const { token } = await loginAs(app, 'cashier');
    const cat = await makeCategory();
    const res = await request(app)
      .post('/api/products')
      .set(auth(token))
      .send({ name: 'Pen', sku: 'p1', category: cat.id, price: 100 });
    expect(res.status).toBe(403);
  });
});

describe('admin product management', () => {
  it('creates a product from multipart fields with an image', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const res = await request(app)
      .post('/api/products')
      .set(auth(token))
      .field('name', 'Blue pen')
      .field('sku', ' pen-001 ')
      .field('category', cat.id)
      .field('price', '12550')
      .field('stock', '40')
      .attach('image', PNG, { filename: 'pen.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.product).toMatchObject({
      id: expect.any(String),
      name: 'Blue pen',
      sku: 'PEN-001',
      category: { id: cat.id, name: 'Pens' },
      price: 12550,
      stock: 40,
      isActive: true,
      image: { url: 'https://res.cloudinary.com/test/img1.png', publicId: 'pos/products/img1' },
    });
    expect(uploadImage).toHaveBeenCalledOnce();
    const stored = await Product.findById(res.body.product.id);
    expect(stored?.image).toMatchObject({ publicId: 'pos/products/img1' });
  });

  it('creates a product from JSON without an image', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const res = await request(app)
      .post('/api/products')
      .set(auth(token))
      .send({ name: 'Eraser', sku: 'ER-1', category: cat.id, price: 2000 });
    expect(res.status).toBe(201);
    expect(res.body.product.stock).toBe(0);
    expect(res.body.product.image).toBeUndefined();
    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('rejects invalid fields, unknown categories and duplicate SKUs', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const base = { name: 'Pen', sku: 'P1', category: cat.id, price: 100 };

    const fractional = await request(app).post('/api/products').set(auth(token)).send({ ...base, price: 1.5 });
    expect(fractional.status).toBe(400);
    const negative = await request(app).post('/api/products').set(auth(token)).send({ ...base, stock: -1 });
    expect(negative.status).toBe(400);
    const noCat = await request(app)
      .post('/api/products')
      .set(auth(token))
      .send({ ...base, category: '507f1f77bcf86cd799439011' });
    expect(noCat.status).toBe(400);

    expect((await request(app).post('/api/products').set(auth(token)).send(base)).status).toBe(201);
    const dup = await request(app).post('/api/products').set(auth(token)).send({ ...base, sku: 'p1' });
    expect(dup.status).toBe(409);
  });

  it('deletes the uploaded image if the product fails to save', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    await Product.create({ name: 'Pen', sku: 'P1', category: cat._id, price: 100 });
    const res = await request(app)
      .post('/api/products')
      .set(auth(token))
      .field('name', 'Pen 2')
      .field('sku', 'P1')
      .field('category', cat.id)
      .field('price', '100')
      .attach('image', PNG, { filename: 'pen.png', contentType: 'image/png' });
    expect(res.status).toBe(409);
    expect(deleteImage).toHaveBeenCalledWith('pos/products/img1');
  });

  it('rejects a non-image file with 400', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const res = await request(app)
      .post('/api/products')
      .set(auth(token))
      .field('name', 'Pen')
      .field('sku', 'P1')
      .field('category', cat.id)
      .field('price', '100')
      .attach('image', Buffer.from('hello'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
    expect(uploadImage).not.toHaveBeenCalled();
    expect(await Product.countDocuments()).toBe(0);
  });

  it('replacing the image deletes the old one', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const created = await request(app)
      .post('/api/products')
      .set(auth(token))
      .field('name', 'Pen')
      .field('sku', 'P1')
      .field('category', cat.id)
      .field('price', '100')
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' });
    const id = created.body.product.id as string;

    const updated = await request(app)
      .patch(`/api/products/${id}`)
      .set(auth(token))
      .field('price', '150')
      .attach('image', PNG, { filename: 'b.png', contentType: 'image/png' });

    expect(updated.status).toBe(200);
    expect(updated.body.product).toMatchObject({
      price: 150,
      image: { publicId: 'pos/products/img2' },
    });
    expect(deleteImage).toHaveBeenCalledExactlyOnceWith('pos/products/img1');
  });

  it('updates fields from JSON and rejects an empty update', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const p = await Product.create({ name: 'Pen', sku: 'P1', category: cat._id, price: 100 });

    const ok = await request(app)
      .patch(`/api/products/${p.id}`)
      .set(auth(token))
      .send({ stock: 7, isActive: false });
    expect(ok.status).toBe(200);
    expect(ok.body.product).toMatchObject({ stock: 7, isActive: false });
    expect(deleteImage).not.toHaveBeenCalled();

    const empty = await request(app).patch(`/api/products/${p.id}`).set(auth(token)).send({});
    expect(empty.status).toBe(400);
  });

  it('parses isActive "false" from multipart as false', async () => {
    const { token } = await loginAs(app, 'admin');
    const cat = await makeCategory();
    const p = await Product.create({ name: 'Pen', sku: 'P1', category: cat._id, price: 100 });
    const res = await request(app)
      .patch(`/api/products/${p.id}`)
      .set(auth(token))
      .field('isActive', 'false');
    expect(res.status).toBe(200);
    expect(res.body.product.isActive).toBe(false);
  });
});

describe('product listing, search and soft delete', () => {
  async function seed() {
    const pens = await makeCategory('Pens');
    const paper = await makeCategory('Paper');
    await Product.create([
      { name: 'Blue ballpoint pen', sku: 'PEN-BLU', category: pens._id, price: 5000 },
      { name: 'Red gel pen', sku: 'PEN-RED', category: pens._id, price: 7000 },
      { name: 'A4 paper ream', sku: 'PAP-A4', category: paper._id, price: 150000 },
    ]);
    return { pens, paper };
  }

  it('searches by name or sku with q (case-insensitive, regex-safe)', async () => {
    const { token } = await loginAs(app, 'cashier');
    await seed();
    const byName = await request(app).get('/api/products?q=GEL').set(auth(token));
    expect(byName.body.products.map((p: { sku: string }) => p.sku)).toEqual(['PEN-RED']);

    const bySku = await request(app).get('/api/products?q=pap-').set(auth(token));
    expect(bySku.body.products.map((p: { sku: string }) => p.sku)).toEqual(['PAP-A4']);

    const regex = await request(app).get('/api/products?q=.*').set(auth(token));
    expect(regex.status).toBe(200);
    expect(regex.body.products).toHaveLength(0);
  });

  it('filters by category', async () => {
    const { token } = await loginAs(app, 'cashier');
    const { pens } = await seed();
    const res = await request(app).get(`/api/products?category=${pens.id}`).set(auth(token));
    expect(res.body.products).toHaveLength(2);
  });

  it('soft delete hides the product from cashiers but not from admins asking for inactive', async () => {
    const admin = await loginAs(app, 'admin');
    const cashier = await loginAs(app, 'cashier');
    await seed();
    const target = await Product.findOne({ sku: 'PEN-RED' });

    const del = await request(app).delete(`/api/products/${target!.id}`).set(auth(admin.token));
    expect(del.status).toBe(204);
    expect((await Product.findById(target!.id))?.isActive).toBe(false);

    const cashierList = await request(app)
      .get('/api/products?includeInactive=true')
      .set(auth(cashier.token));
    expect(cashierList.body.products).toHaveLength(2);
    const cashierGet = await request(app).get(`/api/products/${target!.id}`).set(auth(cashier.token));
    expect(cashierGet.status).toBe(404);

    const adminDefault = await request(app).get('/api/products').set(auth(admin.token));
    expect(adminDefault.body.products).toHaveLength(2);
    const adminAll = await request(app)
      .get('/api/products?includeInactive=true')
      .set(auth(admin.token));
    expect(adminAll.body.products).toHaveLength(3);
    const adminGet = await request(app).get(`/api/products/${target!.id}`).set(auth(admin.token));
    expect(adminGet.status).toBe(200);
  });

  it('validates list query and id params', async () => {
    const { token } = await loginAs(app, 'cashier');
    expect((await request(app).get('/api/products?category=nope').set(auth(token))).status).toBe(400);
    expect((await request(app).get('/api/products/nope').set(auth(token))).status).toBe(400);
  });
});
