import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { MapPin, ChevronRight } from 'lucide-react';
import { useOpenStatus } from '@/components/pharmacy/OpenStatusBadge';

const xaf = (n) => Number(n || 0).toLocaleString('es-ES', { useGrouping: 'always' });

// Disponibilidad de un medicamento concreto: filas con separador, sin tarjetas.
export default function SearchResults({ medicine, pharmacies }) {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!medicine) { setStocks([]); return; }
    setLoading(true);
    base44.entities.StockItem.filter({ medicine_id: medicine.id })
      .then(items => setStocks(items))
      .catch(() => setStocks([]))
      .finally(() => setLoading(false));
  }, [medicine]);

  if (!medicine) return null;

  const pharmacyMap = {};
  (pharmacies || []).forEach(p => { pharmacyMap[p.id] = p; });

  return (
    <div className="mt-4">
      <h2 className="rotulo">Disponibilidad de «{medicine.name}»</h2>

      {loading && <p className="py-6 text-[15px] text-muted-foreground">Buscando farmacias…</p>}

      {!loading && stocks.length === 0 && (
        <p className="py-6 text-[15px] text-muted-foreground">
          Ninguna farmacia tiene este medicamento ahora mismo.
        </p>
      )}

      {!loading && stocks.length > 0 && (
        <div>
          {stocks.map(s => {
            const p = pharmacyMap[s.pharmacy_id];
            if (!p) return null;
            return (
              <Fila key={s.id} stock={s} pharmacy={p} onOpen={() => navigate(`/pharmacy/${p.id}`)} />
            );
          })}
        </div>
      )}
    </div>
  );
}

function Fila({ stock, pharmacy, onOpen }) {
  const st = useOpenStatus(pharmacy);
  const disponible = stock.quantity > 0;
  const pocas = disponible && stock.quantity <= 5;

  return (
    <button onClick={onOpen} className="fila">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold leading-tight text-foreground">{pharmacy.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-[15px] text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {pharmacy.street || pharmacy.city || pharmacy.address}
        </span>
        <span className={`mt-1 inline-flex items-center gap-1.5 text-[13px] ${
          disponible ? (pocas ? 'text-warning' : 'text-primary') : 'text-muted-foreground'
        }`}>
          <span className="punto" aria-hidden="true" />
          {disponible ? (pocas ? 'Pocas unidades' : 'Disponible') : 'Sin stock'}
          {st.status === 'closed' && <span className="text-muted-foreground">· {st.label.toLowerCase()}</span>}
        </span>
      </span>
      <span className="num shrink-0 text-right text-[17px] font-semibold text-foreground">
        {disponible ? `${xaf(stock.price)} XAF` : ''}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}