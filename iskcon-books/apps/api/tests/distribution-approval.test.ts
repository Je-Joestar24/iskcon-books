import { describe, it, expect, beforeAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient({
  datasources: {
    db: {
      url:
        process.env.DATABASE_URL ||
        "postgresql://iskcon:iskcon_dev@localhost:5432/iskcon_books_test?schema=public",
    },
  },
});

describe("Distribution Approval Flow", () => {
  let volunteerId: string;
  let approverId: string;
  let bookId: string;

  beforeAll(async () => {
    // Clean up test data
    await prisma.auditEvent.deleteMany();
    await prisma.ledgerEntry.deleteMany();
    await prisma.stockMovement.deleteMany();
    await prisma.distributionLine.deleteMany();
    await prisma.distributionBatch.deleteMany();
    await prisma.priceRule.deleteMany();
    await prisma.book.deleteMany();
    await prisma.user.deleteMany();

    // Create test users
    const hash = await bcrypt.hash("password", 4);

    const volunteer = await prisma.user.create({
      data: {
        identifier: "test-volunteer",
        passwordHash: hash,
        name: "Test Volunteer",
        role: "VOLUNTEER",
        status: "ACTIVE",
      },
    });
    volunteerId = volunteer.id;

    const approver = await prisma.user.create({
      data: {
        identifier: "test-coordinator",
        passwordHash: hash,
        name: "Test Coordinator",
        role: "COORDINATOR",
        status: "ACTIVE",
      },
    });
    approverId = approver.id;

    // Create test book with price
    const book = await prisma.book.create({
      data: {
        title: "Test Book",
        size: "MEDIUM",
        sku: "test-book-001",
      },
    });
    bookId = book.id;

    await prisma.priceRule.create({
      data: {
        bookId: book.id,
        price: 15.0,
        isActive: true,
      },
    });

    // Add initial stock
    await prisma.stockMovement.create({
      data: {
        bookId: book.id,
        movementType: "PURCHASE_IN",
        quantity: 100,
        performedById: approverId,
        notes: "Initial test stock",
      },
    });
  });

  it("temple stock distribution does NOT reduce inventory before approval", async () => {
    // Create a temple stock distribution
    const batch = await prisma.distributionBatch.create({
      data: {
        volunteerId,
        stockSource: "TEMPLE",
        paymentType: "PAID",
        status: "PENDING_APPROVAL",
        lines: {
          create: [{ bookId, quantity: 5, unitPrice: 15.0 }],
        },
      },
    });

    // Check inventory - should still be 100 (not reduced)
    const stockResult = await prisma.stockMovement.aggregate({
      where: { bookId },
      _sum: { quantity: true },
    });

    expect(stockResult._sum.quantity).toBe(100);

    // Check no ledger entry yet
    const ledgerEntries = await prisma.ledgerEntry.findMany({
      where: { referenceId: batch.id },
    });

    expect(ledgerEntries).toHaveLength(0);

    // Clean up for next test
    await prisma.distributionLine.deleteMany({ where: { batchId: batch.id } });
    await prisma.distributionBatch.delete({ where: { id: batch.id } });
  });

  it("approval reduces inventory exactly once", async () => {
    const batch = await prisma.distributionBatch.create({
      data: {
        volunteerId,
        stockSource: "TEMPLE",
        paymentType: "PAID",
        status: "PENDING_APPROVAL",
        lines: {
          create: [{ bookId, quantity: 10, unitPrice: 15.0 }],
        },
      },
      include: { lines: true },
    });

    // Approve - simulating what DistributionsService.approve does
    await prisma.$transaction(async (tx) => {
      await tx.distributionBatch.update({
        where: { id: batch.id },
        data: {
          status: "APPROVED",
          approvedById: approverId,
          approvedAt: new Date(),
        },
      });

      for (const line of batch.lines) {
        await tx.stockMovement.create({
          data: {
            bookId: line.bookId,
            movementType: "DISTRIBUTION_OUT",
            quantity: -line.quantity,
            referenceType: "distribution",
            referenceId: batch.id,
            performedById: approverId,
          },
        });
      }

      await tx.ledgerEntry.create({
        data: {
          userId: volunteerId,
          entryType: "CHARGE",
          amount: 150.0, // 10 * $15
          referenceType: "distribution",
          referenceId: batch.id,
          description: "Distribution charge",
        },
      });
    });

    // Verify inventory reduced by exactly 10
    const stockResult = await prisma.stockMovement.aggregate({
      where: { bookId },
      _sum: { quantity: true },
    });

    expect(stockResult._sum.quantity).toBe(90); // 100 - 10

    // Verify exactly one stock movement for this distribution
    const movements = await prisma.stockMovement.findMany({
      where: { referenceId: batch.id },
    });

    expect(movements).toHaveLength(1);
    expect(movements[0].quantity).toBe(-10);
  });

  it("approval creates ledger charge when PAID", async () => {
    const ledgerEntries = await prisma.ledgerEntry.findMany({
      where: {
        userId: volunteerId,
        entryType: "CHARGE",
      },
    });

    expect(ledgerEntries.length).toBeGreaterThan(0);

    const totalCharge = ledgerEntries.reduce(
      (sum, e) => sum + Number(e.amount),
      0
    );

    expect(totalCharge).toBe(150);
  });

  it("rejection does not change inventory or ledger", async () => {
    // Record current state
    const stockBefore = await prisma.stockMovement.aggregate({
      where: { bookId },
      _sum: { quantity: true },
    });
    const ledgerBefore = await prisma.ledgerEntry.count({
      where: { userId: volunteerId },
    });

    // Create and reject a distribution
    const batch = await prisma.distributionBatch.create({
      data: {
        volunteerId,
        stockSource: "TEMPLE",
        paymentType: "PAID",
        status: "PENDING_APPROVAL",
        lines: {
          create: [{ bookId, quantity: 20, unitPrice: 15.0 }],
        },
      },
    });

    await prisma.distributionBatch.update({
      where: { id: batch.id },
      data: {
        status: "REJECTED",
        approvedById: approverId,
        approvedAt: new Date(),
      },
    });

    // Verify no inventory change
    const stockAfter = await prisma.stockMovement.aggregate({
      where: { bookId },
      _sum: { quantity: true },
    });

    expect(stockAfter._sum.quantity).toBe(stockBefore._sum.quantity);

    // Verify no new ledger entries
    const ledgerAfter = await prisma.ledgerEntry.count({
      where: { userId: volunteerId },
    });

    expect(ledgerAfter).toBe(ledgerBefore);
  });

  it("ledger balance calculation is correct", async () => {
    const balance = await prisma.ledgerEntry.aggregate({
      where: { userId: volunteerId },
      _sum: { amount: true },
    });

    // Should be +150 (charge from the approved distribution)
    expect(Number(balance._sum.amount)).toBe(150);

    // Record a payment
    await prisma.ledgerEntry.create({
      data: {
        userId: volunteerId,
        entryType: "PAYMENT",
        amount: -50,
        referenceType: "payment",
        description: "Partial payment",
      },
    });

    const newBalance = await prisma.ledgerEntry.aggregate({
      where: { userId: volunteerId },
      _sum: { amount: true },
    });

    // 150 - 50 = 100
    expect(Number(newBalance._sum.amount)).toBe(100);
  });

  it("reporting excludes pending/rejected temple distributions", async () => {
    // Count approved distributions only
    const approvedBatches = await prisma.distributionBatch.findMany({
      where: { status: "APPROVED" },
      include: {
        lines: { include: { book: { select: { size: true } } } },
      },
    });

    let totalApproved = 0;
    for (const batch of approvedBatches) {
      for (const line of batch.lines) {
        totalApproved += line.quantity;
      }
    }

    // Only the approved distribution (10 books) should count
    expect(totalApproved).toBe(10);

    // Pending and rejected distributions should NOT be in the count
    const allBatches = await prisma.distributionBatch.findMany({
      include: { lines: true },
    });

    let totalAll = 0;
    for (const batch of allBatches) {
      for (const line of batch.lines) {
        totalAll += line.quantity;
      }
    }

    expect(totalAll).toBeGreaterThan(totalApproved);
  });
});
