import { useEffect, useState } from 'react';
import { openStatus } from '@/lib/openingHours';

// Recalcula el estado cada minuto mientras la pagina esta abierta
export function useOpenStatus(pharmacy) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);
  return openStatus(pharmacy, now);
}

const TONE = {
  open: { dot: 'bg-emerald-500', ring: 'bg-emerald-400', box: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  closed: { dot: 'bg-red-500', ring: 'bg-red-400', box: 'bg-red-50 text-red-700 ring-red-200' },
};

// Punto parpadeante verde (abierta) o rojo (cerrada); sin horario no se muestra nada
export default function OpenStatusBadge({ pharmacy, showDetail = true, size = 'md' }) {
  const st = useOpenStatus(pharmacy);
  if (st.status === 'unknown') return null;
  const t = TONE[st.status];
  const sm = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full ring-1 ${t.box} ${sm ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
      title={st.detail}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${t.ring}`} />
        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${t.dot}`} />
      </span>
      <span className="font-semibold">{st.label}</span>
      {showDetail && st.detail && <span className="font-normal opacity-80">· {st.detail}</span>}
    </span>
  );
}
