'use client';

import { useActionState } from 'react';
import { keepFields } from '@/components/keep-fields';
import { SubmitButton } from '@/components/submit-button';
import { relations } from '@/lib/family/schema';
import { messages } from '@/lib/messages';
import { addMember } from './actions';

const t = messages.family;

export function AddMemberForm() {
  const [error, action, adding] = useActionState(addMember, null);
  return (
    <form action={action} onSubmit={keepFields(action)} className="card" id="add-member">
      <h2>{t.add}</h2>
      {error && <p role="alert" className="notice">{error}</p>}
      <label htmlFor="nickname">{t.nickname}</label>
      <input id="nickname" name="nickname" maxLength={40} required />
      <label htmlFor="relation">{t.relation}</label>
      <select id="relation" name="relation" defaultValue="parent">
        {relations.map((r) => <option key={r} value={r}>{t.relations[r]}</option>)}
      </select>
      <label htmlFor="birthYear">{t.birthYear}</label>
      <input id="birthYear" name="birthYear" type="number" inputMode="numeric" min={1900} max={2200} required />
      <SubmitButton busy={adding}>{t.save}</SubmitButton>
    </form>
  );
}
