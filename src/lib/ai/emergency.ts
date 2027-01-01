// A fixed list that runs in the browser too, so the warning never waits for the AI.
const phrases = [
  "can't breathe", 'cannot breathe', 'not breathing', 'difficulty breathing', 'trouble breathing',
  'hirap huminga', 'hirap sa paghinga', 'nahihirapan huminga', 'nahihirapang huminga', 'hinde makahinga', 'hindi makahinga', 'di makahinga',
  'chest pain', 'sakit ng dibdib', 'sumasakit ang dibdib', 'masakit ang dibdib', 'naninikip ang dibdib',
  'unconscious', 'passed out', 'fainted', 'walang malay', 'wala malay', 'nawalan ng malay', 'hinimatay',
  'seizure', 'convulsion', 'kombulsyon', 'kinukumbulsyon', 'nagkukumbulsyon',
  'severe bleeding', 'heavy bleeding', "won't stop bleeding", 'maraming dugo', 'dumudugo nang husto',
  'stroke', 'na-stroke', 'heart attack', 'inatake sa puso',
  'overdose', 'poisoned', 'nalason', 'choking', 'nabulunan', 'drowning', 'nalunod',
  'suicide', 'magpakamatay', 'magpapakamatay', 'kill myself', 'kill himself', 'kill herself',
];

const normalize = (text: string) => ` ${text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim()} `;
// Tagalog puts small words between the words of a phrase ("hindi na makahinga"), so both sides are compared without them.
const particles = new Set(
  'na pa po opo daw raw din rin nga ba lang naman kasi ho yata ata talaga siya sya siyang syang niya nya niyang ako akong ko kong mo mong sila kami namin natin ni si ang ng nang yung iyong'.split(' '),
);
const plain = (text: string) => ` ${normalize(text).split(' ').filter((word) => word && !particles.has(word)).join(' ')} `;
const listed = phrases.map(plain);

export function looksLikeEmergency(text: string): boolean {
  const message = plain(text);
  return listed.some((phrase) => message.includes(phrase));
}
