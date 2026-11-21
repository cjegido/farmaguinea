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

// Estado de apertura: punto y texto, sin pastilla de color.
export default function OpenStatusBadge({ pharmacy, showDetail = true, size = 'md' }) {
  const st = useOpenStatus(pharmacy);
  if (st.status === 'unknown') return null;

  const abierta = st.status === 'open';
  return (
    <span
      className={`inline-flex flex-wrap items-center gap-1.5 ${abierta ? 'text-primary' : 'text-muted-foreground'} ${size === 'sm' ? 'text-[13px]' : 'text-[15px]'}`}
      title={st.detail}
    >
      <span className="punto" aria-hidden="true" />
      <span className="font-medium">{st.label}</span>
      {showDetail && st.detail && <span className="text-muted-foreground">· {st.detail}</span>}
    </span>
  );
}