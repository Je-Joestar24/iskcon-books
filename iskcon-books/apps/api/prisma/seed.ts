import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create Super Admin
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await prisma.user.upsert({
    where: { identifier: "superadmin" },
    update: {},
    create: {
      identifier: "superadmin",
      passwordHash: adminPassword,
      name: "Super Admin",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });
  console.log(`Created super admin: ${admin.identifier}`);

  // Create a coordinator
  const coordPassword = await bcrypt.hash("coord123", 12);
  const coordinator = await prisma.user.upsert({
    where: { identifier: "coordinator" },
    update: {},
    create: {
      identifier: "coordinator",
      passwordHash: coordPassword,
      name: "Temple Coordinator",
      role: "COORDINATOR",
      status: "ACTIVE",
    },
  });
  console.log(`Created coordinator: ${coordinator.identifier}`);

  // Create a test volunteer
  const volPassword = await bcrypt.hash("volunteer123", 12);
  const volunteer = await prisma.user.upsert({
    where: { identifier: "volunteer1" },
    update: {},
    create: {
      identifier: "volunteer1",
      passwordHash: volPassword,
      name: "Test Volunteer",
      role: "VOLUNTEER",
      status: "ACTIVE",
    },
  });
  console.log(`Created volunteer: ${volunteer.identifier}`);

  // Seed ISKCON books
  const books = [
    { title: "Bhagavad-gita As It Is", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE" as const, sortOrder: 1 },
    { title: "Srimad-Bhagavatam (Canto 1)", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE" as const, sortOrder: 2 },
    { title: "Sri Caitanya-caritamrta", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE" as const, sortOrder: 3 },
    { title: "Teachings of Lord Caitanya", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE" as const, sortOrder: 4 },
    { title: "The Nectar of Devotion", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE" as const, sortOrder: 5 },
    { title: "Krishna Book", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE" as const, sortOrder: 6 },
    { title: "The Science of Self-Realization", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "MEDIUM" as const, sortOrder: 7 },
    { title: "The Journey of Self-Discovery", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "MEDIUM" as const, sortOrder: 8 },
    { title: "Beyond Birth and Death", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 9 },
    { title: "Easy Journey to Other Planets", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 10 },
    { title: "Raja-vidya: The King of Knowledge", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 11 },
    { title: "The Perfection of Yoga", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 12 },
    { title: "On the Way to Krishna", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 13 },
    { title: "The Nectar of Instruction", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 14 },
    { title: "Isopanisad", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 15 },
    { title: "Chant and Be Happy", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 16 },
    { title: "Coming Back", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 17 },
    { title: "Life Comes from Life", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 18 },
    { title: "The Higher Taste", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL" as const, sortOrder: 19 },
    { title: "Back to Godhead Magazine", author: "ISKCON", size: "SMALL" as const, sortOrder: 20 },
  ];

  for (const bookData of books) {
    const book = await prisma.book.upsert({
      where: {
        sku: bookData.title.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 50),
      },
      update: {},
      create: {
        title: bookData.title,
        author: bookData.author,
        size: bookData.size,
        sku: bookData.title.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 50),
        sortOrder: bookData.sortOrder,
      },
    });

    // Set default price
    const prices: Record<string, number> = {
      SMALL: 5,
      MEDIUM: 15,
      LARGE: 25,
    };

    const existingPrice = await prisma.priceRule.findFirst({
      where: { bookId: book.id, isActive: true },
    });

    if (!existingPrice) {
      await prisma.priceRule.create({
        data: {
          bookId: book.id,
          price: prices[bookData.size],
          isActive: true,
        },
      });
    }
  }

  console.log(`Seeded ${books.length} books with prices`);

  // Add initial stock for some books
  const allBooks = await prisma.book.findMany();
  for (const book of allBooks.slice(0, 10)) {
    const existing = await prisma.stockMovement.findFirst({
      where: { bookId: book.id },
    });

    if (!existing) {
      await prisma.stockMovement.create({
        data: {
          bookId: book.id,
          movementType: "PURCHASE_IN",
          quantity: 50,
          referenceType: "seed",
          performedById: admin.id,
          notes: "Initial seed stock",
        },
      });
    }
  }

  console.log("Seeded initial stock movements");
  console.log("Database seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
