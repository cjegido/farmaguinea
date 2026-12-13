import { useNavigate } from 'react-router-dom';
import Icono from '@/components/icons/Icono';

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
            {pharmacy.is_verified && <Icono nombre="verified" size={18} className="shrink-0 text-primary" />}
          </div>
          <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
            <Icono nombre="pin" size={16} /> {pharmacy.city || pharmacy.address}
          </p>
          {pharmacy.opening_hours && (
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
              <Icono nombre="clock" size={14} /> {pharmacy.opening_hours}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}