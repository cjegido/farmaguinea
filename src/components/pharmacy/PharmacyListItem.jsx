import { useNavigate } from 'react-router-dom';
import { MapPin, Phone, Clock, ShieldCheck } from 'lucide-react';
import { formatDistance } from '@/lib/geo';
import { iconoServicio } from '@/lib/servicios';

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
            {pharmacy.verified && <ShieldCheck className="h-4 w-4 text-primary shrink-0" />}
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
                <Clock className="h-3 w-3" /> 24h
              </span>
            )}
            {typeof distanceKm === 'number' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
            <MapPin className="h-3.5 w-3.5 text-primary" /> {pharmacy.address}{pharmacy.city ? `, ${pharmacy.city}` : ''}
          </p>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {pharmacy.phone && (
              <a href={`tel:${pharmacy.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-1 text-xs text-primary font-medium">
                <Phone className="h-3 w-3" /> {pharmacy.phone}
              </a>
            )}
            {pharmacy.opening_hours && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" /> {pharmacy.opening_hours}
              </span>
            )}
          </div>
          {servicios.length > 0 && (
            <div className="mt-2 flex items-center gap-1.5">
              {servicios.slice(0, 3).map(({ servicio }) => {
                const Icono = iconoServicio(servicio.icono);
                return (
                  <span
                    key={servicio.id}
                    title={servicio.nombre}
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10"
                  >
                    <Icono className="h-3.5 w-3.5 text-primary" />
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