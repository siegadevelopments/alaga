export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  return <span className={`avatar tone-${tone % 4}`} aria-hidden="true">{[...name.trim()][0]?.toUpperCase()}</span>;
}
