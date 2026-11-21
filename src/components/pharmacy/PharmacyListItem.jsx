import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { formatDistance } from '@/lib/geo';
import { useOpenStatus } from '@/components/pharmacy/OpenStatusBadge';
import { currentDuty } from '@/lib/openingHours';

// Fila de farmacia: nombre y detalle a la izquierda, estado a la derecha.
export default function PharmacyListItem({ pharmacy, distanceKm, servicios = [] }) {
  const navigate = useNavigate();
  const st = useOpenStatus(pharmacy);
  const guardia = currentDuty(pharmacy);
  const tipo = pharmacy.tipo_establecimiento === 'laboratorio'
    ? 'Laboratorio'
    : pharmacy.tipo_establecimiento === 'centro_salud' ? 'Centro de salud' : '';

  const estado = guardia || pharmacy.is_24h
    ? 'Abierta 24 h'
    : st.status === 'unknown' ? 'Horario no indicado' : st.status === 'open' ? st.label : st.detail;

  return (
    <button onClick={() => navigate(`/pharmacy/${pharmacy.id}`)} className="fila group">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[17px] font-semibold leading-tight text-foreground">{pharmacy.name}</span>
          {(pharmacy.verified || pharmacy.estado === 'verificada') && (
            <span className="shrink-0 text-[13px] text-muted-foreground">Verificada</span>
          )}
        </span>

        <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">
          {[pharmacy.street || pharmacy.address, pharmacy.city].filter(Boolean).join(', ')}
          {tipo ? ` · ${tipo}` : ''}
        </span>

        <span className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px]">
          <span className={`inline-flex items-center gap-1.5 ${st.status === 'closed' ? 'text-muted-foreground' : 'text-primary'}`}>
            <span className="punto" aria-hidden="true" />
            {estado}
          </span>
          {typeof distanceKm === 'number' && (
            <span className="num text-muted-foreground">· {formatDistance(distanceKm)}</span>
          )}
          {servicios.length > 0 && (
            <span className="text-muted-foreground">
              · {servicios.slice(0, 2).map(({ servicio }) => servicio.nombre).join(', ')}
              {servicios.length > 2 ? ` +${servicios.length - 2}` : ''}
            </span>
          )}
        </span>
      </span>

      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}