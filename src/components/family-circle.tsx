'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { messages } from '@/lib/messages';

const t = messages.circle;
export type CirclePerson = { id: string; name: string; waiting: number };
type Circle = ReturnType<typeof import('./circle-scene').startCircle>;

// You are the heart; your family circles around. The links work with or without the 3D picture.
export function FamilyCircle({ self, others }: { self: CirclePerson | null; others: CirclePerson[] }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const circle = useRef<Circle | null>(null);
  const drag = useRef({ down: false, moved: false, startX: 0, lastX: 0 });
  const [ready, setReady] = useState(false);
  const shown = others.slice(0, 8);
  // Restart only when who is shown, or who has something waiting, changes.
  const shape = shown.map((p) => `${p.id}:${p.waiting > 0}`).join();

  useEffect(() => {
    let cancelled = false;
    import('./circle-scene')
      .then(({ startCircle }) => {
        if (cancelled || !box.current || !canvas.current) return;
        circle.current = startCircle({
          canvas: canvas.current,
          box: box.current,
          labels: [...box.current.querySelectorAll<HTMLElement>('[data-orb]')],
          orbs: shape ? shape.split(',').map((s) => ({ waiting: s.endsWith('true') })) : [],
        });
        setReady(true);
      })
      // No 3D on this phone: the plain list of links stays.
      .catch(() => setReady(false));
    return () => {
      cancelled = true;
      circle.current?.stop();
      circle.current = null;
    };
  }, [shape]);

  const at = (event: React.PointerEvent) => {
    const rect = box.current!.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top] as const;
  };

  // The name under the finger, mouse or keyboard lights up its orb.
  const highlight = (target: EventTarget) => {
    const orb = (target as Element).closest<HTMLElement>('[data-orb]');
    circle.current?.highlight(orb ? Number(orb.dataset.orb) : -1);
  };

  const label = (person: CirclePerson, index: number, name: string) => (
    <Link
      key={person.id}
      data-orb={index}
      className="orb-label"
      href={`/family/${person.id}`}
      draggable={false}
    >
      {name}
      {person.waiting > 0 && <span className="orb-count">{t.waiting(person.waiting)}</span>}
    </Link>
  );

  return (
    <section aria-label={t.title} className="circle">
      <div
        ref={box}
        className={ready ? 'circle-stage circle-ready' : 'circle-stage'}
        onFocus={(event) => highlight(event.target)}
        onBlur={() => circle.current?.highlight(-1)}
        onPointerOver={(event) => highlight(event.target)}
        onPointerLeave={() => circle.current?.highlight(-1)}
        onPointerDown={(event) => {
          drag.current = { down: true, moved: false, startX: event.clientX, lastX: event.clientX };
          circle.current?.ripple(...at(event));
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (!d.down) return;
          if (!d.moved && Math.abs(event.clientX - d.startX) > 8) {
            d.moved = true;
            box.current?.setPointerCapture(event.pointerId);
          }
          if (d.moved) circle.current?.turn(event.clientX - d.lastX);
          d.lastX = event.clientX;
        }}
        onPointerUp={() => { drag.current.down = false; }}
        onPointerCancel={() => { drag.current.down = false; }}
        // A swipe that spins the circle must not also open a page.
        onClickCapture={(event) => { if (drag.current.moved) { event.preventDefault(); event.stopPropagation(); } }}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {self && label(self, 0, t.you)}
        {shown.map((person, i) => label(person, i + 1, person.name))}
      </div>
      {ready && shown.length > 0 && <p className="circle-hint">{t.hint}</p>}
    </section>
  );
}
