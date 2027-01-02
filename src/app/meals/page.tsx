import { activeProfiles } from '@/lib/consent/read';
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
  const people = (await activeProfiles(db, profiles.data)).filter((p) => p.active);
  return (
    <main>
      <h1>{t.title}</h1>
      <HouseholdForm budget={account.data.food_budget_centavos} size={account.data.household_size} />
      <section className="box">
        <h2>{t.restrictions}</h2>
        <p className="muted">{t.restrictionsNote}</p>
        {people.map((p) => {
          const row = restrictions.data.find((r) => r.profile_id === p.id);
          return <RestrictionForm key={p.id} profileId={p.id} nickname={p.nickname} allergies={row?.allergies ?? ''} other={row?.other ?? ''} />;
        })}
      </section>
      <MealIdeas />
      <Nav current="meals" />
    </main>
  );
}
