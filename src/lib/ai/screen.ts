export type Person = { id: string; nickname: string; relation: string };

const relationWords: Record<string, string[]> = {
  parent: ['nanay', 'tatay', 'mama', 'papa', 'mom', 'dad', 'mother', 'father', 'inay', 'itay'],
  grandparent: ['lola', 'lolo', 'grandma', 'grandpa'],
  child: ['anak', 'son', 'daughter', 'bunso'],
  partner: ['asawa', 'husband', 'wife'],
  sibling: ['kuya', 'sister', 'brother', 'kapatid'],
};

// Words that point to one particular person among several with the same relation.
const groups = [
  ['nanay', 'mama', 'mom', 'mother', 'inay'], ['tatay', 'papa', 'dad', 'father', 'itay'],
  ['lola', 'grandma'], ['lolo', 'grandpa'], ['husband'], ['wife'], ['son'], ['daughter'], ['kuya', 'brother'], ['sister'],
];

const words = (text: string) => ` ${text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

// Finds another family member named in the message. It screens known names; it is not a guarantee.
export function otherPersonNamed(text: string, current: Person, people: Person[]): Person | null {
  const message = words(text);
  const has = (word: string) => message.includes(words(word));
  const others = people.filter((p) => p.id !== current.id);
  const byName = others.find((p) => has(p.nickname));
  if (byName) return byName;
  const otherRelation = others.find((p) => p.relation !== current.relation && (relationWords[p.relation] ?? []).some(has));
  if (otherRelation) return otherRelation;
  return others.find((p) => p.relation === current.relation && sameRelationNamed(message, current, p)) ?? null;
}

// Nanay and Tatay are both parents: a word for one of them on the other's page must not pass.
function sameRelationNamed(message: string, current: Person, other: Person): boolean {
  const has = (word: string) => message.includes(words(word));
  const mine = words(current.nickname).trim().split(' ');
  if (words(other.nickname).trim().split(' ').some((w) => w.length >= 3 && !mine.includes(w) && has(w))) return true;
  const groupsOf = (names: string[]) => groups.filter((g) => g.some((word) => names.includes(word)));
  const currentGroups = groupsOf(mine);
  const otherGroups = groupsOf(words(other.nickname).trim().split(' '));
  return groups.some((g) =>
    (relationWords[current.relation] ?? []).includes(g[0]!) && g.some(has) &&
    !currentGroups.includes(g) && (currentGroups.length > 0 || otherGroups.includes(g)));
}
