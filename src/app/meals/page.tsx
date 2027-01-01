import { Nav } from '@/components/nav';
import { requireCaregiver } from '@/lib/db/server';
import { messages } from '@/lib/messages';
import { HouseholdForm, MealIdeas, RestrictionForm } from './forms';

const t = messages.meals;

export default async function MealsPage() {
  const { db } = await requireCaregiver();
  const [account, profiles, restrictions] = await Promise.all([
    db.from('accounts').select('food_budget_centavos, household_size').single(),
    db.from('profiles').select('id, nickname').order('created_at'),
    db.from('food_restrictions').select('profile_id, allergies, other'),
  ]);
  if (account.error || profiles.error || restrictions.error) throw new Error('meals_lookup_failed');
  const people = [];
  for (const p of profiles.data) {
    const consent = await db.rpc('has_active_consent', { target: p.id });
    if (consent.error) throw new Error('consent_lookup_failed');
    if (consent.data === true) people.push(p);
  }
  return (
    <main>
      <h1>{t.title}</h1>
      <HouseholdForm budget={account.data.food_budget_centavos} size={account.data.household_size} />
      <h2>{t.restrictions}</h2>
      <p className="muted">{t.restrictionsNote}</p>
      {people.map((p) => {
        const row = restrictions.data.find((r) => r.profile_id === p.id);
        return <RestrictionForm key={p.id} profileId={p.id} nickname={p.nickname} allergies={row?.allergies ?? ''} other={row?.other ?? ''} />;
      })}
      <MealIdeas />
      <Nav current="meals" />
    </main>
  );
}
