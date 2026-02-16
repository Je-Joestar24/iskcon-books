import { beforeAll, afterAll } from "vitest";

process.env.MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb://localhost:27017/iskcon_books_test?replicaSet=rs0";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.JWT_REFRESH_SECRET = "test-jwt-refresh-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.JWT_REFRESH_EXPIRES_IN = "7d";
process.env.NODE_ENV = "test";
process.env.API_PORT = "3001";

beforeAll(async () => {
  // Migration (indexes) is expected to be run before tests (npm run db:migrate)
});

afterAll(async () => {
  const { disconnectDatabase } = await import("../src/config/database");
  await disconnectDatabase();
});
