import { useNavigate } from 'react-router-dom';
import Icono from '@/components/icons/Icono';
import { formatDistance } from '@/lib/geo';
import { iconoDeServicio } from '@/lib/servicios';

export default function PharmacyListItem({ pharmacy, distanceKm, servicios = [] }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(`/pharmacy/${pharmacy.id}`)}
      className="w-full text-left p-4 surface surface-hover"
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <span className="text-primary font-bold text-lg">{pharmacy.name?.[0]?.toUpperCase()}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-semibold text-foreground truncate">{pharmacy.name}</h3>
            {pharmacy.verified && <Icono nombre="verified" size={18} className="shrink-0 text-primary" />}
            {pharmacy.tipo_establecimiento === 'laboratorio' && (
              <span className="text-[10px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                Laboratorio
              </span>
            )}
            {pharmacy.tipo_establecimiento === 'centro_salud' && (
              <span className="text-[10px] font-semibold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200">
                Centro de salud
              </span>
            )}
            {pharmacy.is_24h && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                <Icono nombre="clock" size={14} /> 24h
              </span>
            )}
            {typeof distanceKm === 'number' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
            <Icono nombre="pin" size={16} className="text-primary" /> {pharmacy.address}{pharmacy.city ? `, ${pharmacy.city}` : ''}
          </p>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {pharmacy.phone && (
              <a href={`tel:${pharmacy.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-1 text-xs text-primary font-medium">
                <Icono nombre="phone-call" size={14} /> {pharmacy.phone}
              </a>
            )}
            {pharmacy.opening_hours && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Icono nombre="clock" size={14} /> {pharmacy.opening_hours}
              </span>
            )}
          </div>
          {servicios.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5">
              {servicios.slice(0, 3).map(({ servicio }) => {
                const IconoServicio = iconoDeServicio(servicio);
                return (
                  <span
                    key={servicio.id}
                    title={servicio.nombre}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-[#E8EEFC] text-[#1D4ED8]"
                  >
                    <IconoServicio size={14} />
                  </span>
                );
              })}
              {servicios.length > 3 && (
                <span className="text-[10px] font-medium text-muted-foreground">+{servicios.length - 3}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}