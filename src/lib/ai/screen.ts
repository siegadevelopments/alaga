export type Person = { id: string; nickname: string; relation: string };

const relationWords: Record<string, string[]> = {
  parent: ['nanay', 'tatay', 'mama', 'papa', 'mom', 'dad', 'mother', 'father', 'inay', 'itay'],
  grandparent: ['lola', 'lolo', 'grandma', 'grandpa'],
  child: ['anak', 'son', 'daughter', 'bunso'],
  partner: ['asawa', 'husband', 'wife'],
  sibling: ['kuya', 'sister', 'brother', 'kapatid'],
};

const words = (text: string) => ` ${text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

// Finds another family member named in the message. It screens known names; it is not a guarantee.
export function otherPersonNamed(text: string, current: Person, people: Person[]): Person | null {
  const message = words(text);
  const has = (word: string) => message.includes(words(word));
  const others = people.filter((p) => p.id !== current.id);
  const byName = others.find((p) => has(p.nickname));
  if (byName) return byName;
  return others.find((p) => p.relation !== current.relation && (relationWords[p.relation] ?? []).some(has)) ?? null;
}
