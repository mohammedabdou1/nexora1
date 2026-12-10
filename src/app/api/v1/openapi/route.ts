import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    openapi: '3.0.3',
    info: {
      title: 'Nexora SaaS ERP API',
      version: '1.0.0',
      description: 'Enterprise Multi-Tenant Accounting & ERP API (BigInt Decimal + Egyptian/UAE Tax)',
    },
    paths: {
      '/api/v1/auth': { post: { summary: 'Authenticate or Sign Up (HTTP-Only Cookie)' } },
      '/api/v1/journal-entries': { post: { summary: 'Post balanced double-entry journal' } },
      '/api/v1/invoices': { post: { summary: 'Create multi-currency sales invoice' } },
      '/api/v1/tax': { post: { summary: 'Compute VAT 14%/5% & Form 41 WHT' } },
      '/api/v1/banking': { post: { summary: 'Bank reconciliation diff' } },
      '/api/v1/reports': { post: { summary: 'Financial statements & Trial Balance' } },
      '/api/v1/files': { post: { summary: 'Upload & manage attachments' } },
      '/api/v1/enterprise': { get: { summary: 'Enterprise modules status' } },
      '/api/v1/governance': { get: { summary: 'IFRS, Treasury & Forensic Audit' } },
      '/api/v1/operations-ext': { get: { summary: 'Year-End, Manufacturing, Projects & ESG' } },
      '/api/v1/audit-ext': { get: { summary: 'Documents & Auditor Portal' } },
      '/api/v1/exclusives': { get: { summary: 'Inbox, Proposals, Find & Recode, Tax Simulator' } },
    },
  });
}
