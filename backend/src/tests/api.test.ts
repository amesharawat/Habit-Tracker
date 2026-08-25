import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../app';
import { prisma } from '../config/db';

describe('Habit Tracker API', () => {
  let authToken: string;
  let userId: string;
  let testHabitId: string;

  const testEmail = `tester_${Date.now()}@example.com`;
  const testPassword = 'Password123!';
  const testTimezone = 'Asia/Kolkata';

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    if (userId) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe('Authentication Endpoints', () => {
    it('registers a new user with an assigned IANA timezone', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: testEmail,
        password: testPassword,
        timezone: testTimezone,
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe(testEmail);
      expect(res.body.data.user.timezone).toBe(testTimezone);
      expect(res.body.data.token).toBeDefined();

      authToken = res.body.data.token;
      userId = res.body.data.user.id;
    });

    it('rejects registration with an invalid IANA timezone', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: `invalid_tz_${Date.now()}@example.com`,
        password: 'Password123!',
        timezone: 'Mars/Olympus_Mons',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Invalid IANA timezone');
    });

    it('logs in successfully and returns JWT token', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testEmail,
        password: testPassword,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeDefined();
    });

    it('fetches authenticated user profile', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe(testEmail);
      expect(res.body.data.user.timezone).toBe(testTimezone);
    });
  });

  describe('Habits CRUD Endpoints', () => {
    it('creates a new habit', async () => {
      const res = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Drink 2L Water',
          description: 'Stay hydrated throughout the day',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.habit.name).toBe('Drink 2L Water');
      expect(res.body.data.habit.currentStreak).toBe(0);

      testHabitId = res.body.data.habit.id;
    });

    it('gets user habits with streaks', async () => {
      const res = await request(app)
        .get('/api/habits')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.habits)).toBe(true);
    });
  });

  describe('Check-in and Streak Validation', () => {
    it('records check-in for today in user timezone', async () => {
      const res = await request(app)
        .post(`/api/habits/${testHabitId}/checkin`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ note: 'Morning glass of water' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.streaks.currentStreak).toBe(1);
      expect(res.body.data.streaks.isCompletedToday).toBe(true);
    });

    it('rejects duplicate check-in for the same day', async () => {
      const res = await request(app)
        .post(`/api/habits/${testHabitId}/checkin`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ note: 'Another drink' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('already checked in');
    });

    it('rejects backfilling a future date', async () => {
      const futureDate = '2099-12-31';
      const res = await request(app)
        .post(`/api/habits/${testHabitId}/backfill`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ date: futureDate });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('future date');
    });

    it('rejects dates before the habit was created', async () => {
      const oldDate = '2020-01-01';
      const res = await request(app)
        .post(`/api/habits/${testHabitId}/backfill`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ date: oldDate });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('before the habit was created');
    });
  });
});