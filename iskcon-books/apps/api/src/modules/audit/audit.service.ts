import { PoolClient } from "pg";
import { query } from "../../config";

interface CreateAuditEventParams {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  meta?: Record<string, unknown>;
}

export class AuditService {
  /**
   * Create an audit event.
   * Pass a PoolClient to run inside an existing transaction.
   */
  static async log(params: CreateAuditEventParams, tx?: PoolClient) {
    const sql = `
      INSERT INTO audit_events (actor_id, action, entity_type, entity_id, summary, meta)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`;
    const values = [
      params.actorId,
      params.action,
      params.entityType,
      params.entityId,
      params.summary,
      params.meta ? JSON.stringify(params.meta) : null,
    ];
    const run = tx ? tx.query(sql, values) : query(sql, values);
    const { rows } = await run;
    return rows[0];
  }

  static async findMany(options: {
    page?: number;
    limit?: number;
    actorId?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 50;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (options.actorId) { conditions.push(`ae.actor_id = $${idx++}`); values.push(options.actorId); }
    if (options.action) { conditions.push(`ae.action = $${idx++}`); values.push(options.action); }
    if (options.entityType) { conditions.push(`ae.entity_type = $${idx++}`); values.push(options.entityType); }
    if (options.entityId) { conditions.push(`ae.entity_id = $${idx++}`); values.push(options.entityId); }
    if (options.startDate) { conditions.push(`ae.created_at >= $${idx++}`); values.push(options.startDate); }
    if (options.endDate) { conditions.push(`ae.created_at <= $${idx++}`); values.push(options.endDate); }

    const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

    const countResult = await query(
      `SELECT COUNT(*) FROM audit_events ae ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const dataResult = await query(
      `SELECT ae.*, u.name AS actor_name, u.identifier AS actor_identifier
       FROM audit_events ae
       LEFT JOIN users u ON u.id = ae.actor_id
       ${where}
       ORDER BY ae.created_at DESC
       LIMIT $${idx++} OFFSET $${idx++}`,
      [...values, limit, offset]
    );

    return {
      data: dataResult.rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actor: r.actor_name ? { name: r.actor_name, identifier: r.actor_identifier } : null,
        action: r.action,
        entityType: r.entity_type,
        entityId: r.entity_id,
        summary: r.summary,
        meta: r.meta,
        createdAt: r.created_at,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
}
