import { decimalAdd, decimalSub, round2 } from '@/lib/decimal';
import { calculateEgyptianMonthlySalaryTax } from '@/modules/egyptian-tax';

export function computeEmployeeNetPay(basicSalary: number, allowances: number): {
  gross: bigint;
  socialInsurance: bigint;
  incomeTax: bigint;
  netPay: bigint;
} {
  const grossNum = basicSalary + allowances;
  const gross = round2(grossNum);
  const socialInsurance = round2(basicSalary * 0.11);
  const incomeTax = round2(calculateEgyptianMonthlySalaryTax(grossNum));
  const deductions = decimalAdd(socialInsurance, incomeTax);
  return {
    gross,
    socialInsurance,
    incomeTax,
    netPay: decimalSub(gross, deductions),
  };
}
