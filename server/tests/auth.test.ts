import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createUser, getRtCookie, loginAs, PASSWORD } from './helpers.js';

const app = createApp();

describe('POST /api/auth/login', () => {
  it('returns an access token, user and httpOnly rt cookie', async () => {
    const user = await createUser({ email: 'Cash@Test.com' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cash@test.com', password: PASSWORD });

    expect(res.status).toBe(200);
    expect(typeof res.body.accessToken).toBe('string');
    expect(res.body.user).toMatchObject({ id: user.id, email: 'cash@test.com', role: 'cashier' });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user._id).toBeUndefined();

    const setCookie = String(res.headers['set-cookie']);
    expect(setCookie).toMatch(/rt=/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/Path=\/api\/auth/);
    expect(setCookie).toMatch(/SameSite=Strict/i);
  });

  it('rejects a wrong password with a generic 401', async () => {
    const user = await createUser();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('rejects an unknown email with the same 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('rejects an inactive user with 401', async () => {
    const user = await createUser({ isActive: false });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('validates the body', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with a garbage token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
  });

  it('returns the current user with a valid token', async () => {
    const { token, user } = await loginAs(app, 'cashier');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, role: 'cashier', isActive: true });
  });
});

describe('POST /api/auth/refresh', () => {
  it('returns 401 without a cookie', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('rotates the cookie and rejects the old one', async () => {
    const { cookie } = await loginAs(app, 'cashier');
    expect(cookie).toBeDefined();

    const first = await request(app).post('/api/auth/refresh').set('Cookie', cookie!);
    expect(first.status).toBe(200);
    expect(typeof first.body.accessToken).toBe('string');
    const next = getRtCookie(first.headers);
    expect(next).toBeDefined();
    expect(next).not.toBe(cookie);

    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', cookie!);
    expect(reuse.status).toBe(401);

    const again = await request(app).post('/api/auth/refresh').set('Cookie', next!);
    expect(again.status).toBe(200);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the session so refresh gets 401', async () => {
    const { cookie } = await loginAs(app, 'cashier');

    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie!);
    expect(out.status).toBe(204);
    expect(String(out.headers['set-cookie'])).toMatch(/rt=;/);

    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookie!);
    expect(res.status).toBe(401);
  });
});
