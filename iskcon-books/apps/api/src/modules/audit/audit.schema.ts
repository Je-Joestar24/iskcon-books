import { z } from "zod";

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const auditListQuerySchema = paginationSchema.extend({
  search: z.string().min(1).max(200).optional(),
  action: z.string().max(80).optional(),
  entityType: z.string().max(80).optional(),
  entityId: z.string().max(80).optional(),
  actorId: z.string().max(80).optional(),
  startDate: z.string().max(30).optional(),
  endDate: z.string().max(30).optional(),
});

export type AuditListQuery = z.infer<typeof auditListQuerySchema>;

export function parseAuditListQuery(query: unknown): AuditListQuery {
  return auditListQuerySchema.parse(query);
}
