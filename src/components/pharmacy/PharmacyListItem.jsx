import { useNavigate } from 'react-router-dom';
import { MapPin, Phone, Clock, ShieldCheck } from 'lucide-react';
import { formatDistance } from '@/lib/geo';

export default function PharmacyListItem({ pharmacy, distanceKm }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(`/pharmacy/${pharmacy.id}`)}
      className="w-full text-left rounded-2xl p-4 glow-card glow-card-hover"
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-400/20 to-emerald-400/10 border border-teal-400/25 flex items-center justify-center shrink-0">
          <span className="text-teal-300 font-bold text-lg">{pharmacy.name?.[0]?.toUpperCase()}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="font-semibold text-foreground truncate">{pharmacy.name}</h3>
            {pharmacy.verified && <ShieldCheck className="h-4 w-4 text-teal-400 shrink-0" />}
            {pharmacy.is_24h && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full border border-amber-400/25">
                <Clock className="h-3 w-3" /> 24h
              </span>
            )}
            {typeof distanceKm === 'number' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full glow-pill">
                {formatDistance(distanceKm)}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
            <MapPin className="h-3.5 w-3.5 text-teal-400/70" /> {pharmacy.address}{pharmacy.city ? `, ${pharmacy.city}` : ''}
          </p>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {pharmacy.phone && (
              <a href={`tel:${pharmacy.phone}`} onClick={e => e.stopPropagation()} className="flex items-center gap-1 text-xs text-teal-400 font-medium">
                <Phone className="h-3 w-3" /> {pharmacy.phone}
              </a>
            )}
            {pharmacy.opening_hours && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" /> {pharmacy.opening_hours}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}