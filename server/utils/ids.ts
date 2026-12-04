import { uuidv7 } from 'uuidv7';

export function newId(): string {
  return uuidv7();
}

export function formatQuoteCode(year: number, sequenceNumber: number): string {
  return `COT-${year}-${String(sequenceNumber).padStart(4, '0')}`;
}
