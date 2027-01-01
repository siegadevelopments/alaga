import { describe, expect, test } from 'vitest';
import { looksLikeEmergency } from '@/lib/ai/emergency';
import { withoutAllergens } from '@/lib/ai/meals';
import { otherPersonNamed, type Person } from '@/lib/ai/screen';

describe('emergency phrases with everyday Tagalog particles', () => {
  test.each([
    'Hindi na makahinga si Nanay', 'di siya makahinga', 'hindi po sya makahinga', 'masakit yung dibdib niya',
    'Sumasakit na ang dibdib ni Tatay', 'nahihirapan siyang huminga', 'nawalan po siya ng malay', 'wala nang malay si lolo',
  ])('%s', (message) => expect(looksLikeEmergency(message)).toBe(true));

  test.each(['Check-up ni Nanay sa Friday', 'Masakit ang ulo ni Miguel', 'Sundo kay Miguel 3pm'])(
    'does not warn for: %s', (message) => expect(looksLikeEmergency(message)).toBe(false));
});

describe('allergy words in another number', () => {
  const dropped = (allergy: string, ingredient: string) =>
    withoutAllergens([{ name: 'Dish', ingredients: [ingredient], estimatedPesos: 1, steps: 'Cook.' }], [allergy]).length === 0;
  test.each([
    ['anchovies', 'anchovy sauce'], ['anchovy', 'dried anchovies'], ['strawberries', 'strawberry jam'],
    ['cookies', 'cookie crumbs'], ['peanuts', 'peanut butter'],
  ])('%s is found in "%s"', (allergy, ingredient) => expect(dropped(allergy, ingredient)).toBe(true));
});

describe('two members with the same relation', () => {
  const p = (id: string, nickname: string, relation: string): Person => ({ id, nickname, relation });
  const nanay = p('1', 'Nanay', 'parent');
  const named = (text: string, current: Person, ...others: Person[]) =>
    otherPersonNamed(text, current, [current, ...others])?.id ?? null;

  test('the other parent is caught by a relation word or part of their name', () => {
    const ben = p('2', 'Tatay Ben', 'parent');
    expect(named('Gamot ni Tatay 8am', nanay, ben)).toBe('2');
    expect(named('Check-up ni Ben sa Friday', nanay, ben)).toBe('2');
    expect(named('Gamot ni papa', nanay, p('2', 'Jun', 'parent'))).toBe('2');
    expect(named('Check-up ni lolo', p('3', 'Lola', 'grandparent'), p('4', 'Pedring', 'grandparent'))).toBe('4');
  });

  test('words for the person whose page it is do not switch', () => {
    const ben = p('2', 'Tatay Ben', 'parent');
    expect(named('Gamot ni Nanay 8am', nanay, ben)).toBeNull();
    expect(named('Gamot ni mama', nanay, ben)).toBeNull();
    expect(named('Gamot ni Tatay', ben, nanay)).toBeNull();
  });
});
