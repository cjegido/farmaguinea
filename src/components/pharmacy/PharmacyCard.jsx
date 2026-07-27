import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, BadgeCheck } from 'lucide-react';

export default function PharmacyCard({ pharmacy }) {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(`/pharmacy/${pharmacy.id}`)}
      className="w-full text-left bg-white rounded-xl border border-slate-200 p-4 hover:border-emerald-400 hover:shadow-sm transition"
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0 overflow-hidden">
          {pharmacy.logo_url ? (
            <img src={pharmacy.logo_url} alt={pharmacy.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-emerald-700 font-bold text-lg">{pharmacy.name?.[0]?.toUpperCase()}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold text-slate-800 truncate">{pharmacy.name}</h3>
            {pharmacy.is_verified && <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />}
          </div>
          <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
            <MapPin className="h-3.5 w-3.5" /> {pharmacy.city || pharmacy.address}
          </p>
          {pharmacy.opening_hours && (
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
              <Clock className="h-3 w-3" /> {pharmacy.opening_hours}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}