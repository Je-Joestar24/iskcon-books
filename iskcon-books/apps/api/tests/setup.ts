import { beforeAll, afterAll } from "vitest";

// Set test environment variables before any imports
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://iskcon:iskcon_dev@localhost:5432/iskcon_books_test?schema=public";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.JWT_REFRESH_SECRET = "test-jwt-refresh-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.JWT_REFRESH_EXPIRES_IN = "7d";
process.env.NODE_ENV = "test";
process.env.API_PORT = "3001";

beforeAll(async () => {
  // Database setup would go here (prisma migrate reset --force)
});

afterAll(async () => {
  const { prisma } = await import("../src/config/database");
  await prisma.$disconnect();
});
