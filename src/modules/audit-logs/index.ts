export interface AuditLogInput {
  orgId: string;
  action: string;
  detail: string;
  actor: string;
}

export function formatAuditEntry(input: AuditLogInput) {
  return {
    orgId: input.orgId,
    action: input.action.trim(),
    detail: input.detail.trim(),
    actor: input.actor.trim(),
  };
}
