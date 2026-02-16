import { query } from "../../config";
import { NotFoundError, ForbiddenError } from "../../utils/errors";
import { AuditService } from "../audit/audit.service";

export class UsersService {
  static async findMany(options: { page?: number; limit?: number; role?: string; status?: string; search?: string }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (options.role) { conditions.push(`role = $${idx++}`); values.push(options.role); }
    if (options.status) { conditions.push(`status = $${idx++}`); values.push(options.status); }
    if (options.search) {
      conditions.push(`(name ILIKE $${idx} OR identifier ILIKE $${idx})`);
      values.push(`%${options.search}%`);
      idx++;
    }

    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countRes = await query(`SELECT COUNT(*) FROM users ${where}`, values);
    const total = parseInt(countRes.rows[0].count, 10);

    const dataRes = await query(
      `SELECT id, identifier, name, role, status, created_at
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataRes.rows.map((u) => ({
        id: u.id, identifier: u.identifier, name: u.name, role: u.role, status: u.status, createdAt: u.created_at,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async findById(id: string) {
    const { rows } = await query(
      "SELECT id, identifier, name, role, status, created_at FROM users WHERE id = $1", [id]
    );
    if (rows.length === 0) throw new NotFoundError("User");
    const u = rows[0];
    return { id: u.id, identifier: u.identifier, name: u.name, role: u.role, status: u.status, createdAt: u.created_at };
  }

  static async updateRole(userId: string, newRole: string, actorId: string, actorRole: string) {
    const { rows } = await query("SELECT * FROM users WHERE id = $1", [userId]);
    if (rows.length === 0) throw new NotFoundError("User");
    const user = rows[0];

    if (newRole === "SUPER_ADMIN" && actorRole !== "SUPER_ADMIN") {
      throw new ForbiddenError("Only SUPER_ADMIN can assign SUPER_ADMIN role");
    }

    const oldRole = user.role;
    const { rows: updated } = await query(
      `UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2
       RETURNING id, identifier, name, role, status`,
      [newRole, userId]
    );

    await AuditService.log({
      actorId,
      action: "USER_ROLE_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: `Role changed from ${oldRole} to ${newRole} for ${user.name}`,
      meta: { oldRole, newRole },
    });

    return updated[0];
  }

  static async updateStatus(userId: string, newStatus: string, actorId: string) {
    const { rows } = await query("SELECT * FROM users WHERE id = $1", [userId]);
    if (rows.length === 0) throw new NotFoundError("User");
    const user = rows[0];

    const oldStatus = user.status;
    const { rows: updated } = await query(
      `UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2
       RETURNING id, identifier, name, role, status`,
      [newStatus, userId]
    );

    await AuditService.log({
      actorId,
      action: "USER_STATUS_CHANGED",
      entityType: "User",
      entityId: userId,
      summary: `Status changed from ${oldStatus} to ${newStatus} for ${user.name}`,
      meta: { oldStatus, newStatus },
    });

    return updated[0];
  }
}
