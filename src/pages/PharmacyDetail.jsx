import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { ArrowLeft, MapPin, Phone, Clock, BadgeCheck, Package } from 'lucide-react';

export default function PharmacyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pharmacy, setPharmacy] = useState(null);
  const [stocks, setStocks] = useState([]);
  const [medicines, setMedicines] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      base44.entities.Pharmacy.get(id).catch(() => null),
      base44.entities.StockItem.filter({ pharmacy_id: id }).catch(() => []),
    ]).then(async ([p, s]) => {
      setPharmacy(p);
      setStocks(s);
      const ids = [...new Set(s.map(x => x.medicine_id))];
      const meds = {};
      await Promise.all(ids.map(mid =>
        base44.entities.Medicine.get(mid).then(m => { meds[mid] = m; }).catch(() => {})
      ));
      setMedicines(meds);
      setLoading(false);
    });
  }, [id]);

  if (loading) return <div className="max-w-lg mx-auto px-4 py-10 text-center text-slate-500">Cargando...</div>;
  if (!pharmacy) return <div className="max-w-lg mx-auto px-4 py-10 text-center text-slate-500">Farmacia no encontrada.</div>;

  return (
    <div className="max-w-lg mx-auto px-4 py-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-slate-500 mb-4 text-sm">
        <ArrowLeft className="h-4 w-4" /> Volver
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6">
        <div className="flex items-start gap-3">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center shrink-0 overflow-hidden">
            {pharmacy.logo_url ? (
              <img src={pharmacy.logo_url} alt={pharmacy.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-emerald-700 font-bold text-2xl">{pharmacy.name?.[0]?.toUpperCase()}</span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-xl font-bold text-slate-800">{pharmacy.name}</h1>
              {pharmacy.is_verified && <BadgeCheck className="h-5 w-5 text-emerald-600" />}
            </div>
            <p className="text-sm text-slate-500 flex items-center gap-1 mt-1"><MapPin className="h-4 w-4" /> {pharmacy.address}</p>
          </div>
        </div>
        <div className="mt-4 space-y-1.5 text-sm text-slate-600">
          {pharmacy.city && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-slate-400" /> {pharmacy.city}</p>}
          {pharmacy.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-slate-400" /> {pharmacy.phone}</p>}
          {pharmacy.opening_hours && <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-slate-400" /> {pharmacy.opening_hours}</p>}
        </div>
      </div>

      <h2 className="font-semibold text-slate-800 mb-3">Medicamentos disponibles</h2>
      {stocks.length === 0 ? (
        <p className="text-slate-500 text-sm">Esta farmacia aun no ha publicado medicamentos.</p>
      ) : (
        <div className="space-y-2">
          {stocks.map(s => {
            const m = medicines[s.medicine_id];
            const available = s.quantity > 0;
            return (
              <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800">{m?.name || 'Medicamento'}</p>
                    {m?.active_ingredient && <p className="text-xs text-slate-500">{m.active_ingredient} · {m.concentration}</p>}
                    {m?.requires_prescription && <span className="inline-block mt-1 text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">Receta</span>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-emerald-700">{Number(s.price).toLocaleString()} XAF</p>
                    <p className={`text-xs flex items-center gap-1 justify-end ${available ? 'text-emerald-600' : 'text-red-500'}`}>
                      <Package className="h-3 w-3" /> {available ? `${s.quantity} en stock` : 'Agotado'}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}