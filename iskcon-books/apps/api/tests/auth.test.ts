import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import bcrypt from "bcryptjs";
import { getDb, setDbForTesting, disconnectDatabase } from "../src/config";
import { AuthService } from "../src/modules/auth/auth.service";

describe("Auth: signup (register) and login", () => {
  let client: MongoClient;
  let mongod: MongoMemoryServer;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    client = new MongoClient(uri);
    await client.connect();
    const db = client.db();
    setDbForTesting(db, client);

    await db.collection("users").deleteMany({});
    await db.collection("auditEvents").deleteMany({});
  }, 30000);

  afterAll(async () => {
    await disconnectDatabase();
    setDbForTesting(null);
    await mongod.stop();
  });

  describe("AuthService.register (signup)", () => {
    it("creates a new user with VOLUNTEER role and PENDING status", async () => {
      const result = await AuthService.register({
        identifier: "newuser",
        email: "newuser@example.com",
        password: "securepass123",
        name: "New User",
      });

      expect(result).toMatchObject({
        identifier: "newuser",
        email: "newuser@example.com",
        name: "New User",
        role: "VOLUNTEER",
        status: "PENDING",
      });
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
    });

    it("persists user in database with hashed password", async () => {
      const db = getDb();
      const user = await db.collection("users").findOne({ identifier: "newuser" });
      expect(user).toBeDefined();
      expect(user!.name).toBe("New User");
      expect(user!.email).toBe("newuser@example.com");
      expect(user!.role).toBe("VOLUNTEER");
      expect(user!.status).toBe("PENDING");
      expect(user!.passwordHash).toBeDefined();
      expect(user!.passwordHash).not.toBe("securepass123");
      const match = await bcrypt.compare("securepass123", user!.passwordHash);
      expect(match).toBe(true);
    });

    it("throws ConflictError when identifier is already taken", async () => {
      const err = await AuthService.register({
        identifier: "newuser",
        email: "another@example.com",
        password: "anotherpass",
        name: "Duplicate User",
      }).then(() => null, (e: unknown) => e as { message: string; statusCode: number });
      expect(err).not.toBeNull();
      expect(err!.message).toBe("Identifier already taken");
      expect(err!.statusCode).toBe(409);
    });

    it("throws ConflictError when email is already taken", async () => {
      const err = await AuthService.register({
        identifier: "different-user",
        email: "newuser@example.com",
        password: "anotherpass",
        name: "Duplicate Email",
      }).then(() => null, (e: unknown) => e as { message: string; statusCode: number });
      expect(err).not.toBeNull();
      expect(err!.message).toBe("Email already taken");
      expect(err!.statusCode).toBe(409);
    });

    it("creates audit event for registration", async () => {
      const db = getDb();
      const auditEvents = await db
        .collection("auditEvents")
        .find({ action: "USER_REGISTERED", entityType: "User" })
        .toArray();
      expect(auditEvents.length).toBeGreaterThan(0);
      const last = auditEvents[auditEvents.length - 1];
      expect(last.summary).toContain("New User");
      expect(last.summary).toContain("newuser");
      expect(last.summary).toContain("newuser@example.com");
    });
  });

  describe("AuthService.login", () => {
    const activeIdentifier = "login-active";
    const pendingIdentifier = "login-pending";
    const suspendedIdentifier = "login-suspended";

    beforeAll(async () => {
      const db = getDb();
      const hash = await bcrypt.hash("mypassword", 4);

      await db.collection("users").insertOne({
        identifier: activeIdentifier,
        email: "active@example.com",
        passwordHash: hash,
        name: "Active User",
        role: "VOLUNTEER",
        status: "ACTIVE",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await db.collection("users").insertOne({
        identifier: pendingIdentifier,
        email: "pending@example.com",
        passwordHash: hash,
        name: "Pending User",
        role: "VOLUNTEER",
        status: "PENDING",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await db.collection("users").insertOne({
        identifier: suspendedIdentifier,
        email: "suspended@example.com",
        passwordHash: hash,
        name: "Suspended User",
        role: "VOLUNTEER",
        status: "SUSPENDED",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });

    it("returns accessToken, refreshToken, and user for valid credentials", async () => {
      const result = await AuthService.login({
        identifier: activeIdentifier,
        password: "mypassword",
      });

      expect(result).toHaveProperty("accessToken");
      expect(result).toHaveProperty("refreshToken");
      expect(result.user).toMatchObject({
        identifier: activeIdentifier,
        email: "active@example.com",
        name: "Active User",
        role: "VOLUNTEER",
        status: "ACTIVE",
      });
      expect(result.user.id).toBeDefined();
      expect(typeof result.accessToken).toBe("string");
      expect(result.accessToken.length).toBeGreaterThan(0);
      expect(typeof result.refreshToken).toBe("string");
      expect(result.refreshToken.length).toBeGreaterThan(0);
    });

    it("allows login using email", async () => {
      const result = await AuthService.login({
        email: "active@example.com",
        password: "mypassword",
      });

      expect(result.user).toMatchObject({
        identifier: activeIdentifier,
        email: "active@example.com",
      });
      expect(typeof result.accessToken).toBe("string");
      expect(result.accessToken.length).toBeGreaterThan(0);
    });

    it("throws UnauthorizedError for wrong password", async () => {
      const err = await AuthService.login({
        identifier: activeIdentifier,
        password: "wrongpassword",
      }).then(() => null, (e: unknown) => e as { message: string; statusCode: number });
      expect(err).not.toBeNull();
      expect(err!.message).toBe("Invalid credentials");
      expect(err!.statusCode).toBe(401);
    });

    it("throws UnauthorizedError for unknown identifier", async () => {
      const err = await AuthService.login({
        identifier: "nonexistent-user-999",
        password: "mypassword",
      }).then(() => null, (e: unknown) => e as { message: string; statusCode: number });
      expect(err).not.toBeNull();
      expect(err!.message).toBe("Invalid credentials");
      expect(err!.statusCode).toBe(401);
    });

    it("throws ForbiddenError when account is PENDING", async () => {
      const err = await AuthService.login({
        identifier: pendingIdentifier,
        password: "mypassword",
      }).then(() => null, (e: unknown) => e as { message: string; statusCode: number });
      expect(err).not.toBeNull();
      expect(err!.message).toContain("pending approval");
      expect(err!.statusCode).toBe(403);
    });

    it("throws ForbiddenError when account is SUSPENDED", async () => {
      const err = await AuthService.login({
        identifier: suspendedIdentifier,
        password: "mypassword",
      }).then(() => null, (e: unknown) => e as { message: string; statusCode: number });
      expect(err).not.toBeNull();
      expect(err!.message).toContain("suspended");
      expect(err!.statusCode).toBe(403);
    });
  });
});
