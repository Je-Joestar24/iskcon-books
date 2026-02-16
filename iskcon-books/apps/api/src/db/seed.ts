import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

import bcrypt from "bcryptjs";
import { pool, query } from "../config/database";

async function seed() {
  console.log("Seeding database...");

  // Create Super Admin
  const adminHash = await bcrypt.hash("admin123", 12);
  const { rows: [admin] } = await query(
    `INSERT INTO users (identifier, password_hash, name, role, status)
     VALUES ('superadmin', $1, 'Super Admin', 'SUPER_ADMIN', 'ACTIVE')
     ON CONFLICT (identifier) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, identifier`,
    [adminHash]
  );
  console.log(`Created super admin: ${admin.identifier}`);

  // Create Coordinator
  const coordHash = await bcrypt.hash("coord123", 12);
  const { rows: [coordinator] } = await query(
    `INSERT INTO users (identifier, password_hash, name, role, status)
     VALUES ('coordinator', $1, 'Temple Coordinator', 'COORDINATOR', 'ACTIVE')
     ON CONFLICT (identifier) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, identifier`,
    [coordHash]
  );
  console.log(`Created coordinator: ${coordinator.identifier}`);

  // Create Volunteer
  const volHash = await bcrypt.hash("volunteer123", 12);
  const { rows: [volunteer] } = await query(
    `INSERT INTO users (identifier, password_hash, name, role, status)
     VALUES ('volunteer1', $1, 'Test Volunteer', 'VOLUNTEER', 'ACTIVE')
     ON CONFLICT (identifier) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, identifier`,
    [volHash]
  );
  console.log(`Created volunteer: ${volunteer.identifier}`);

  // Seed ISKCON books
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
    const { rows: [book] } = await query(
      `INSERT INTO books (title, author, size, sku, sort_order)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (sku) DO UPDATE SET title = EXCLUDED.title
       RETURNING id, title, size`,
      [b.title, b.author, b.size, sku, b.sortOrder]
    );

    // Set price if none exists
    const { rows: existingPrice } = await query(
      "SELECT id FROM price_rules WHERE book_id = $1 AND is_active = TRUE LIMIT 1",
      [book.id]
    );
    if (existingPrice.length === 0) {
      await query(
        "INSERT INTO price_rules (book_id, price, is_active) VALUES ($1, $2, TRUE)",
        [book.id, prices[book.size]]
      );
    }
  }
  console.log(`Seeded ${books.length} books with prices`);

  // Add initial stock for first 10 books
  const { rows: allBooks } = await query("SELECT id FROM books ORDER BY sort_order ASC LIMIT 10");
  for (const book of allBooks) {
    const { rows: existingStock } = await query(
      "SELECT id FROM stock_movements WHERE book_id = $1 LIMIT 1", [book.id]
    );
    if (existingStock.length === 0) {
      await query(
        `INSERT INTO stock_movements (book_id, movement_type, quantity, reference_type, performed_by_id, notes)
         VALUES ($1, 'PURCHASE_IN', 50, 'seed', $2, 'Initial seed stock')`,
        [book.id, admin.id]
      );
    }
  }

  console.log("Seeded initial stock movements");
  console.log("Database seeding complete!");
}

seed()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => pool.end());
