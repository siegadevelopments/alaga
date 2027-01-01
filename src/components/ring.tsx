// A progress wheel. The words beside or inside it carry the meaning.
export function Ring({ part, whole, label }: { part: number; whole: number; label: string }) {
  const share = whole > 0 ? Math.min(part / whole, 1) : 0;
  return (
    <span className="ring">
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle className="ring-track" cx="18" cy="18" r="15.5" />
        {share > 0 && <circle className="ring-fill" cx="18" cy="18" r="15.5" pathLength="100" strokeDasharray={`${share * 100} 100`} />}
      </svg>
      <span>{label}</span>
    </span>
  );
}
