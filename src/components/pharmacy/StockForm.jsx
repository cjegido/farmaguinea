import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Package, AlertCircle } from 'lucide-react';

export default function StockForm({ medicineData, pharmacyId, onSubmit, isOffline }) {
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const priceNum = parseFloat(price);
    const quantityNum = parseInt(quantity);

    if (!price || isNaN(priceNum) || priceNum <= 0) {
      setError('Ingresa un precio valido en XAF');
      return;
    }
    if (!quantity || isNaN(quantityNum) || quantityNum <= 0) {
      setError('Ingresa una cantidad valida');
      return;
    }
    if (!expiryDate) {
      setError('Ingresa la fecha de caducidad');
      return;
    }

    const stockData = {
      pharmacy_id: pharmacyId,
      medicine_id: medicineData.id,
      price: priceNum,
      quantity: quantityNum,
      expiry_date: expiryDate,
      last_updated_by_pharmacy: new Date().toISOString(),
      medicine_name: medicineData.name,
      medicine_barcode: medicineData.barcode,
    };

    setSubmitting(true);
    await onSubmit(stockData);
    setSubmitting(false);

    setPrice('');
    setQuantity('');
    setExpiryDate('');
  };

  return (
    <Card className="p-4 border-emerald-200 bg-emerald-50/50">
      <div className="flex items-center gap-2 mb-3">
        <Package className="h-5 w-5 text-emerald-600" />
        <div>
          <h3 className="font-semibold text-sm">{medicineData.name}</h3>
          {medicineData.dosage && (
            <p className="text-xs text-muted-foreground">{medicineData.dosage}</p>
          )}
        </div>
        {isOffline && (
          <Badge variant="outline" className="ml-auto text-orange-600 border-orange-300 bg-orange-50 text-xs">
            Modo offline
          </Badge>
        )}
      </div>

      {medicineData.active_ingredient && (
        <p className="text-xs text-muted-foreground mb-3">
          Principio activo: {medicineData.active_ingredient}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs">Precio (XAF)</Label>
            <Input
              type="number"
              placeholder="Ej: 500"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="h-9 text-sm"
              min="0"
              step="50"
            />
          </div>
          <div>
            <Label className="text-xs">Cantidad</Label>
            <Input
              type="number"
              placeholder="Ej: 10"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="h-9 text-sm"
              min="0"
            />
          </div>
        </div>
        <div>
          <Label className="text-xs">Fecha de Caducidad</Label>
          <Input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="h-9 text-sm"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2 rounded-md">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          disabled={submitting}
          className="w-full bg-emerald-600 hover:bg-emerald-700 h-9"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Save className="h-4 w-4 mr-2" />
          )}
          {isOffline ? 'Guardar (se sincronizara)' : 'Guardar Stock'}
        </Button>
      </form>
    </Card>
  );
}