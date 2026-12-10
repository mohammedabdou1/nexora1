/**
 * BigInt fixed-point decimal engine (scale 10^4 = 4 decimal places).
 * Never use IEEE-754 floating-point arithmetic for monetary totals.
 */

const SCALE = 10000n;
const SCALE_DIGITS = 4;

export function toScaledBigInt(value: string | number | bigint): bigint {
  if (typeof value === 'bigint') return value;
  const str = String(value).trim().replace(/,/g, '');
  if (!str || str === '-' || str === '.') return 0n;

  const negative = str.startsWith('-');
  const unsigned = negative ? str.slice(1) : str;
  const [intPartRaw = '0', fracPartRaw = ''] = unsigned.split('.');
  const intPart = intPartRaw.replace(/\D/g, '') || '0';
  const fracPadded = (fracPartRaw.replace(/\D/g, '') + '0000').slice(0, SCALE_DIGITS);

  const scaled = BigInt(intPart) * SCALE + BigInt(fracPadded);
  return negative ? -scaled : scaled;
}

export function fromScaledBigInt(scaled: bigint, decimals = 2): string {
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const intPart = abs / SCALE;
  const fracPart = abs % SCALE;
  const fracStr = fracPart.toString().padStart(SCALE_DIGITS, '0').slice(0, decimals);
  const sign = negative ? '-' : '';
  return decimals > 0 ? `${sign}${intPart}.${fracStr}` : `${sign}${intPart}`;
}

export function decimalAdd(a: string | number | bigint, b: string | number | bigint): bigint {
  return toScaledBigInt(a) + toScaledBigInt(b);
}

export function decimalSub(a: string | number | bigint, b: string | number | bigint): bigint {
  return toScaledBigInt(a) - toScaledBigInt(b);
}

export function round2(value: string | number | bigint): bigint {
  const scaled = toScaledBigInt(value);
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const rem = abs % 100n;
  let rounded = abs - rem;
  if (rem >= 50n) rounded += 100n;
  return negative ? -rounded : rounded;
}

export function fmt(value: string | number | bigint): string {
  const numStr = fromScaledBigInt(round2(value), 2);
  const [intPart, fracPart] = numStr.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${formattedInt}.${fracPart}`;
}

export function decimalMul(a: string | number | bigint, b: string | number | bigint): bigint {
  const sa = toScaledBigInt(a);
  const sb = toScaledBigInt(b);
  const prod = sa * sb;
  const half = SCALE / 2n;
  return prod >= 0n ? (prod + half) / SCALE : (prod - half) / SCALE;
}

export function decimalDiv(a: string | number | bigint, b: string | number | bigint): bigint {
  const sa = toScaledBigInt(a);
  const sb = toScaledBigInt(b);
  if (sb === 0n) return 0n;
  const scaled = sa * SCALE;
  const half = (sb < 0n ? -sb : sb) / 2n;
  return (scaled >= 0n) === (sb >= 0n)
    ? (scaled + half) / sb
    : (scaled - half) / sb;
}
