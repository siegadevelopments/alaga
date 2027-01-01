// Three friendly helpers for the welcome screen. Decoration only.
const face = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="-11" cy="0" r="7" fill="#fff" /><circle cx="11" cy="0" r="7" fill="#fff" />
    <circle cx="-10" cy="1" r="3.5" fill="#1f2a23" /><circle cx="10" cy="1" r="3.5" fill="#1f2a23" />
    <path d="M-8 13q8 8 16 0" fill="none" stroke="#1f2a23" strokeWidth="3" strokeLinecap="round" />
  </g>
);

export function Buddies() {
  return (
    <svg className="buddies" viewBox="0 0 320 210" aria-hidden="true">
      <ellipse cx="160" cy="194" rx="130" ry="10" fill="#1f2a23" opacity="0.1" />
      <g className="buddy">
        <rect x="28" y="62" width="70" height="126" rx="35" fill="#f2c14e" />
        <path d="M28 125h70v28a35 35 0 0 1-70 0Z" fill="#fff4d6" />
        {face(63, 101)}
      </g>
      <g className="buddy buddy-2">
        <path d="M160 188c-40-28-68-52-68-86 0-22 16-38 37-38 13 0 24 7 31 18 7-11 18-18 31-18 21 0 37 16 37 38 0 34-28 58-68 86Z" fill="#e0715a" />
        {face(160, 112)}
      </g>
      <g className="buddy buddy-3">
        <path d="M224 78h70l-9 100a12 12 0 0 1-12 11h-28a12 12 0 0 1-12-11Z" fill="#cfe8e6" />
        <path d="M229 130h60l-4 48a12 12 0 0 1-12 11h-28a12 12 0 0 1-12-11Z" fill="#6fb7c4" />
        {face(259, 112)}
      </g>
    </svg>
  );
}
