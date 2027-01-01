// A fixed list that runs in the browser too, so the warning never waits for the AI.
const phrases = [
  "can't breathe", 'cannot breathe', 'not breathing', 'difficulty breathing', 'trouble breathing',
  'hirap huminga', 'hirap sa paghinga', 'nahihirapan huminga', 'nahihirapang huminga', 'hindi makahinga', 'di makahinga',
  'chest pain', 'sakit ng dibdib', 'sumasakit ang dibdib', 'masakit ang dibdib', 'naninikip ang dibdib',
  'unconscious', 'passed out', 'fainted', 'walang malay', 'nawalan ng malay', 'hinimatay',
  'seizure', 'convulsion', 'kombulsyon', 'kinukumbulsyon', 'nagkukumbulsyon',
  'severe bleeding', 'heavy bleeding', "won't stop bleeding", 'maraming dugo', 'dumudugo nang husto',
  'stroke', 'na-stroke', 'heart attack', 'inatake sa puso',
  'overdose', 'poisoned', 'nalason', 'choking', 'nabulunan', 'drowning', 'nalunod',
  'suicide', 'magpakamatay', 'magpapakamatay', 'kill myself', 'kill himself', 'kill herself',
];

const normalize = (text: string) => ` ${text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim()} `;
const listed = phrases.map(normalize);

export function looksLikeEmergency(text: string): boolean {
  const message = normalize(text);
  return listed.some((phrase) => message.includes(phrase));
}
