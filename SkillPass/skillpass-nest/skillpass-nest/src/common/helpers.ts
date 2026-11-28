import { Role } from './enums';

export const isReviewer = (role: Role): boolean => role === Role.Evaluator || role === Role.Admin;

export const roundToTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

export function isDuplicateEntry(error: any): boolean {
  return (error?.code ?? error?.driverError?.code) === 'ER_DUP_ENTRY';
}
