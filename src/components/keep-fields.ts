import { startTransition, type FormEvent } from 'react';

// React clears a form after its action, even when saving failed. Submitting this way keeps what was typed.
export const keepFields = (dispatch: (data: FormData) => void) => (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  startTransition(() => dispatch(data));
};
