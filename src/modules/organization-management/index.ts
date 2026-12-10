export interface OrganizationContext {
  id: string;
  code: string;
  name: string;
  baseCurrency: string;
  selectedPeriod: string;
  periodClosed: boolean;
}

export function assertOrgScope(recordOrgId: string, activeOrgId: string): boolean {
  return Boolean(recordOrgId && activeOrgId && recordOrgId === activeOrgId);
}
