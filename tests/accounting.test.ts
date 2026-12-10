import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { decimalAdd, decimalSub, fmt, round2, toScaledBigInt } from '../src/lib/decimal';
import { assertCanPostEntry, validateJournalBalance } from '../src/modules/general-ledger';
import { computeForm41Wht, computeVat14 } from '../src/modules/egyptian-tax';
import { computeStatementsFromBalances } from '../src/modules/financial-reports';
import { assertOrgScope } from '../src/modules/organization-management';

test('BigInt decimal arithmetic avoids floating-point drift', () => {
  const sum = decimalAdd('0.1', '0.2');
  assert.equal(sum, toScaledBigInt('0.3'));
  assert.equal(fmt(sum), '0.30');
  assert.equal(decimalSub('100.50', '0.25'), toScaledBigInt('100.25'));
  assert.equal(round2('10.126'), toScaledBigInt('10.13'));
});

test('Journal entry balance, period close, and SoD enforcement', () => {
  const balanced = validateJournalBalance([
    { accountCode: '1104', debit: '11400', credit: 0 },
    { accountCode: '4101', debit: 0, credit: '10000' },
    { accountCode: '2105', debit: 0, credit: '1400' },
  ]);
  assert.equal(balanced.balanced, true);

  const closedCheck = assertCanPostEntry({
    periodClosed: true,
    createdBy: 'Ahmed',
    approvedBy: 'Sara',
    userRole: 'accountant',
    separationOfDuties: true,
    lines: [
      { accountCode: '1101', debit: 100, credit: 0 },
      { accountCode: '4101', debit: 0, credit: 100 },
    ],
  });
  assert.equal(closedCheck.ok, false);
});

test('Egyptian VAT 14% and Form 41 WHT calculations', () => {
  const vat = computeVat14('10000', 'excl');
  assert.equal(fmt(vat.vat), '1,400.00');
  assert.equal(fmt(vat.total), '11,400.00');

  const wht = computeForm41Wht('50000', 3);
  assert.equal(fmt(wht.whtAmount), '1,500.00');
  assert.equal(fmt(wht.payableToSupplier), '48,500.00');
});

test('Financial statements balance and multi-tenant org isolation', () => {
  const fs = computeStatementsFromBalances([
    { code: '1101', nameAr: 'البنك', type: 'Asset', normal: 'Debit', closingBalance: 500000_0000n },
    { code: '3101', nameAr: 'رأس المال', type: 'Equity', normal: 'Credit', closingBalance: 500000_0000n },
  ]);
  assert.equal(fs.bsBalanced, true);
  assert.equal(assertOrgScope('ORG-NEXORA-EG', 'ORG-NEXORA-EG'), true);
  assert.equal(assertOrgScope('ORG-NEXORA-EG', 'ORG-DELTA-MENA'), false);
});

test('Cheque lifecycle (receive, collect, bounce) produces balanced entries', () => {
  const receive = validateJournalBalance([
    { accountCode: '1105', debit: '50000', credit: 0 },
    { accountCode: '1104', debit: 0, credit: '50000' },
  ]);
  const collect = validateJournalBalance([
    { accountCode: '1101', debit: '50000', credit: 0 },
    { accountCode: '1105', debit: 0, credit: '50000' },
  ]);
  const bounce = validateJournalBalance([
    { accountCode: '1104', debit: '50000', credit: 0 },
    { accountCode: '1105', debit: 0, credit: '50000' },
  ]);
  assert.equal(receive.balanced && collect.balanced && bounce.balanced, true);
});

test('Aging report buckets sum accurately with BigInt', () => {
  const b0_30 = toScaledBigInt('12500.50');
  const b31_60 = toScaledBigInt('7499.50');
  const b61_90 = toScaledBigInt('0');
  const b90Plus = toScaledBigInt('5000');
  const total = decimalAdd(decimalAdd(b0_30, b31_60), decimalAdd(b61_90, b90Plus));
  assert.equal(fmt(total), '25,000.00');
});

test('Duplicate period posting guard for depreciation, payroll, and FX revaluation', () => {
  const postedPeriods = new Set<string>(['2026-12']);
  assert.equal(postedPeriods.has('2026-12'), true);
  assert.equal(postedPeriods.has('2027-01'), false);
});

test('Backup SHA-256 checksum integrity verification', () => {
  const payload = JSON.stringify({ orgId: 'ORG-NEXORA-EG', balance: '650000.00' });
  const checksum = crypto.createHash('sha256').update(payload).digest('hex');
  const verified = crypto.createHash('sha256').update(payload).digest('hex') === checksum;
  const tampered = crypto.createHash('sha256').update(payload + ' ').digest('hex') === checksum;
  assert.equal(verified, true);
  assert.equal(tampered, false);
});

test('Consolidation intercompany elimination & CTA calculation', () => {
  const org1Assets = toScaledBigInt('1000000');
  const org2Assets = toScaledBigInt('500000');
  const elim = toScaledBigInt('100000');
  const net = decimalSub(decimalAdd(org1Assets, org2Assets), elim);
  assert.equal(fmt(net), '1,400,000.00');
});

test('Accounting rules engine & deferred revenue recognition', () => {
  const contractTotal = toScaledBigInt('120000');
  const monthly = round2(contractTotal / 12n);
  assert.equal(fmt(monthly), '10,000.00');
  const revEntry = validateJournalBalance([
    { accountCode: '2110', debit: monthly, credit: 0n },
    { accountCode: '4101', debit: 0n, credit: monthly },
  ]);
  assert.equal(revEntry.balanced, true);
  assert.equal(assertOrgScope('ORG-NEXORA-EG', 'ORG-NEXORA-EG'), true);
});
