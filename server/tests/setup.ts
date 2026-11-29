import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { connectDB, disconnectDB } from '../src/config/db.js';

let replSet: MongoMemoryReplSet | undefined;

beforeAll(async () => {
  // A replica set (not a standalone) so Mongo transactions work in tests.
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDB(replSet.getUri());
  // Build indexes (e.g. unique email) before tests run, so 409 checks are deterministic.
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
});

afterEach(async () => {
  const collections = await mongoose.connection.db?.collections();
  await Promise.all((collections ?? []).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await disconnectDB();
  await replSet?.stop();
});
