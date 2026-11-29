import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createUser, loginAs, PASSWORD } from './helpers.js';

const app = createApp();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('/api/users guards', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(401);
  });

  it('returns 403 for a cashier', async () => {
    const { token } = await loginAs(app, 'cashier');
    const res = await request(app).get('/api/users').set(auth(token));
    expect(res.status).toBe(403);
  });
});

describe('admin user management', () => {
  it('lists users', async () => {
    const { token } = await loginAs(app, 'admin');
    await createUser();
    const res = await request(app).get('/api/users').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(2);
    expect(res.body.users[0].passwordHash).toBeUndefined();
  });

  it('creates a cashier, then 409 on duplicate email', async () => {
    const { token } = await loginAs(app, 'admin');
    const body = { name: 'New Cashier', email: 'New@Shop.com', password: 'secret123', role: 'cashier' };

    const res = await request(app).post('/api/users').set(auth(token)).send(body);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'new@shop.com', role: 'cashier', isActive: true });
    expect(res.body.user.passwordHash).toBeUndefined();

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'new@shop.com', password: 'secret123' });
    expect(login.status).toBe(200);

    const dup = await request(app).post('/api/users').set(auth(token)).send(body);
    expect(dup.status).toBe(409);
  });

  it('validates create input', async () => {
    const { token } = await loginAs(app, 'admin');
    const res = await request(app)
      .post('/api/users')
      .set(auth(token))
      .send({ name: '', email: 'bad', password: 'short' });
    expect(res.status).toBe(400);
  });

  it('updates a user and deactivation kills their sessions', async () => {
    const { token } = await loginAs(app, 'admin');
    const cashier = await loginAs(app, 'cashier');

    const res = await request(app)
      .patch(`/api/users/${cashier.user.id}`)
      .set(auth(token))
      .send({ name: 'Renamed', isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ name: 'Renamed', isActive: false });

    const refresh = await request(app).post('/api/auth/refresh').set('Cookie', cashier.cookie!);
    expect(refresh.status).toBe(401);
  });

  it('returns 404 for an unknown id and 400 for a malformed id', async () => {
    const { token } = await loginAs(app, 'admin');
    const missing = await request(app)
      .patch('/api/users/507f1f77bcf86cd799439011')
      .set(auth(token))
      .send({ name: 'X' });
    expect(missing.status).toBe(404);

    const bad = await request(app).patch('/api/users/abc').set(auth(token)).send({ name: 'X' });
    expect(bad.status).toBe(400);
  });

  it('stops an admin deactivating themselves or changing their own role', async () => {
    const { token, user } = await loginAs(app, 'admin');
    const deactivate = await request(app)
      .patch(`/api/users/${user.id}`)
      .set(auth(token))
      .send({ isActive: false });
    expect(deactivate.status).toBe(400);

    const demote = await request(app)
      .patch(`/api/users/${user.id}`)
      .set(auth(token))
      .send({ role: 'cashier' });
    expect(demote.status).toBe(400);
  });

  it('resets a password and revokes that user’s sessions', async () => {
    const { token } = await loginAs(app, 'admin');
    const cashier = await loginAs(app, 'cashier');

    const res = await request(app)
      .patch(`/api/users/${cashier.user.id}/password`)
      .set(auth(token))
      .send({ password: 'brand-new-pass' });
    expect(res.status).toBe(204);

    const refresh = await request(app).post('/api/auth/refresh').set('Cookie', cashier.cookie!);
    expect(refresh.status).toBe(401);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: cashier.user.email, password: PASSWORD });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: cashier.user.email, password: 'brand-new-pass' });
    expect(newLogin.status).toBe(200);
  });
});
