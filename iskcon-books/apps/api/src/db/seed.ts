import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

async function seed() {
  const uri = process.env.MONGODB_URI!;
  if (!uri) {
    console.error("MONGODB_URI is not set");
    process.exit(1);
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    console.log("Seeding database...");

    // ─── Users ────────────────────────────────────────────
    const usersCol = db.collection("users");

    const adminHash = await bcrypt.hash("admin123", 12);
    const admin = await usersCol.findOneAndUpdate(
      { identifier: "superadmin" },
      {
        $set: { passwordHash: adminHash, email: "superadmin@iskcon.local", name: "Super Admin", role: "SUPER_ADMIN", status: "ACTIVE", updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    console.log(`Created super admin: superadmin`);

    const coordHash = await bcrypt.hash("coord123", 12);
    await usersCol.findOneAndUpdate(
      { identifier: "coordinator" },
      {
        $set: { passwordHash: coordHash, email: "coordinator@iskcon.local", name: "Temple Coordinator", role: "COORDINATOR", status: "ACTIVE", updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    console.log(`Created coordinator: coordinator`);

    const volHash = await bcrypt.hash("volunteer123", 12);
    await usersCol.findOneAndUpdate(
      { identifier: "volunteer1" },
      {
        $set: { passwordHash: volHash, email: "volunteer1@iskcon.local", name: "Test Volunteer", role: "VOLUNTEER", status: "ACTIVE", updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );
    console.log(`Created volunteer: volunteer1`);

    // ─── Books ────────────────────────────────────────────
    const booksCol = db.collection("books");
    const priceRulesCol = db.collection("priceRules");

    const books = [
      { title: "Bhagavad-gita As It Is", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE", sortOrder: 1 },
      { title: "Srimad-Bhagavatam (Canto 1)", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE", sortOrder: 2 },
      { title: "Sri Caitanya-caritamrta", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE", sortOrder: 3 },
      { title: "Teachings of Lord Caitanya", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE", sortOrder: 4 },
      { title: "The Nectar of Devotion", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE", sortOrder: 5 },
      { title: "Krishna Book", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "LARGE", sortOrder: 6 },
      { title: "The Science of Self-Realization", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "MEDIUM", sortOrder: 7 },
      { title: "The Journey of Self-Discovery", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "MEDIUM", sortOrder: 8 },
      { title: "Beyond Birth and Death", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 9 },
      { title: "Easy Journey to Other Planets", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 10 },
      { title: "Raja-vidya: The King of Knowledge", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 11 },
      { title: "The Perfection of Yoga", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 12 },
      { title: "On the Way to Krishna", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 13 },
      { title: "The Nectar of Instruction", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 14 },
      { title: "Isopanisad", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 15 },
      { title: "Chant and Be Happy", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 16 },
      { title: "Coming Back", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 17 },
      { title: "Life Comes from Life", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 18 },
      { title: "The Higher Taste", author: "A.C. Bhaktivedanta Swami Prabhupada", size: "SMALL", sortOrder: 19 },
      { title: "Back to Godhead Magazine", author: "ISKCON", size: "SMALL", sortOrder: 20 },
    ];

    const prices: Record<string, number> = { SMALL: 5, MEDIUM: 15, LARGE: 25 };

    for (const b of books) {
      const sku = b.title.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 50);
      const book = await booksCol.findOneAndUpdate(
        { sku },
        {
          $set: { title: b.title, author: b.author, size: b.size, sortOrder: b.sortOrder, isActive: true, updatedAt: new Date() },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true, returnDocument: "after" }
      );

      const existingPrice = await priceRulesCol.findOne({ bookId: book!._id, isActive: true });
      if (!existingPrice) {
        await priceRulesCol.insertOne({
          bookId: book!._id,
          price: prices[b.size],
          isActive: true,
          validFrom: new Date(),
          validUntil: null,
          createdAt: new Date(),
        });
      }
    }
    console.log(`Seeded ${books.length} books with prices`);

    // ─── Initial stock for first 10 books ─────────────────
    const stockCol = db.collection("stockMovements");
    const firstBooks = await booksCol.find().sort({ sortOrder: 1 }).limit(10).toArray();
    for (const book of firstBooks) {
      const existing = await stockCol.findOne({ bookId: book._id });
      if (!existing) {
        await stockCol.insertOne({
          bookId: book._id,
          movementType: "PURCHASE_IN",
          quantity: 50,
          referenceType: "seed",
          referenceId: null,
          performedById: admin!._id,
          notes: "Initial seed stock",
          createdAt: new Date(),
        });
      }
    }

    console.log("Seeded initial stock movements");
    console.log("Database seeding complete!");
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();
