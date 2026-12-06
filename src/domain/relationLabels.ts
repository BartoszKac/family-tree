import type { Sex } from './models';

export type RelationRole =
  | 'self'
  | 'parent'
  | 'sibling'
  | 'partner'
  | 'child'
  | 'grandparent';

const LABELS: Record<RelationRole, Record<Sex, string>> = {
  self: { male: 'ty', female: 'ty', other: 'ty' },
  parent: { male: 'ojciec', female: 'matka', other: 'rodzic' },
  sibling: { male: 'brat', female: 'siostra', other: 'rodzeństwo' },
  partner: { male: 'mąż', female: 'żona', other: 'partner' },
  child: { male: 'syn', female: 'córka', other: 'dziecko' },
  grandparent: { male: 'dziadek', female: 'babcia', other: 'dziadek' },
};

/** Polish name of a relation, e.g. ("parent", "male") -> "ojciec". */
export function relationLabel(role: RelationRole, sex: Sex): string {
  return LABELS[role][sex];
}
