import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Package, AlertTriangle, Clock } from '@/components/icons/IconosPanel';
import { format, isBefore, addMonths } from 'date-fns';
import { es } from 'date-fns/locale';

function ExpiryBadge({ expiryDate }) {
  const expiry = new Date(expiryDate);
  const now = new Date();
  const threeMonthsFromNow = addMonths(now, 3);

  if (isBefore(expiry, now)) {
    return (
      <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">
        <AlertTriangle className="h-3 w-3 mr-1" />
        Vencido
      </Badge>
    );
  }

  if (isBefore(expiry, threeMonthsFromNow)) {
    return (
      <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">
        <Clock className="h-3 w-3 mr-1" />
        Proximo a vencer
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-200">
      {format(expiry, 'MMM yyyy', { locale: es })}
    </Badge>
  );
}

export default function StockList({ items, medicines, isLoading }) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-4 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-3/4 mb-2" />
            <div className="h-3 bg-slate-50 rounded w-1/2" />
          </Card>
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="h-12 w-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500">No tienes medicamentos en stock</p>
        <p className="text-xs text-slate-400 mt-1">Escanea un codigo de barras para empezar</p>
      </div>
    );
  }

  const getMedicineName = (medicineId) => {
    const medicine = medicines?.find((m) => m.id === medicineId);
    return medicine?.name || 'Medicamento desconocido';
  };

  const getMedicineDosage = (medicineId) => {
    const medicine = medicines?.find((m) => m.id === medicineId);
    return medicine?.dosage || '';
  };

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.id} className="p-4 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h4 className="font-medium text-sm truncate">{getMedicineName(item.medicine_id)}</h4>
              {getMedicineDosage(item.medicine_id) && (
                <p className="text-xs text-muted-foreground">{getMedicineDosage(item.medicine_id)}</p>
              )}
              <div className="flex items-center gap-3 mt-2">
                <span className="text-sm font-semibold text-emerald-700">
                  {item.price?.toLocaleString()} XAF
                </span>
                <span className="text-xs text-slate-500">
                  Stock: {item.quantity}
                </span>
              </div>
            </div>
            <ExpiryBadge expiryDate={item.expiry_date} />
          </div>
        </Card>
      ))}
    </div>
  );
}