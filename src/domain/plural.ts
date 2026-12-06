/**
 * Polish plural forms: one ("1 osoba"), few ("2 osoby") and many ("5 osób").
 */
export interface PluralForms {
  one: string;
  few: string;
  many: string;
}

export function plural(count: number, forms: PluralForms): string {
  if (count === 1) return forms.one;
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  const isFew = lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14);
  return isFew ? forms.few : forms.many;
}

export const PEOPLE: PluralForms = { one: 'osoba', few: 'osoby', many: 'osób' };
export const GENERATIONS: PluralForms = { one: 'pokolenie', few: 'pokolenia', many: 'pokoleń' };
