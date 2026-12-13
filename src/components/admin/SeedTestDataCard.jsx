import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Database, Loader2, CheckCircle2, AlertTriangle } from '@/components/icons/IconosPanel';
import { apiErrorMessage } from '@/lib/apiError';

// Carga el catalogo de 100 medicamentos y la farmacia de prueba "Farmacia Annobón" con 50 en stock.
// La funcion del servidor no duplica nada si se ejecuta otra vez.
export default function SeedTestDataCard({ onDone }) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const run = async () => {
    if (!confirm('Se añadirán al catálogo los 100 medicamentos del formulario y se creará «Farmacia Annobón» con 50 en stock. ¿Continuar?')) return;
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await base44.functions.invoke('seedTestCatalog', {});
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      setResult(data);
      onDone?.();
    } catch (e) {
      setError(apiErrorMessage(e, 'No se pudo completar la carga'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="surface p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
          <Database className="h-4 w-4 text-primary" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-foreground">Datos de prueba</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Añade al catálogo los 100 medicamentos más usados en Guinea Ecuatorial (sin precio) y crea
            «Farmacia Annobón» con 50 de ellos en stock para hacer pruebas. No duplica lo que ya exista.
          </p>
          <Button onClick={run} disabled={running} size="sm" className="mt-3">
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
            {running ? 'Cargando… puede tardar un minuto' : 'Cargar datos de prueba'}
          </Button>
          {result && (
            <p className="mt-3 flex items-start gap-2 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Hecho. Medicamentos nuevos en el catálogo: {result.created_medicines} de {result.medicines_in_catalog}.
                {' '}{result.created_pharmacy ? 'Farmacia Annobón creada' : 'Farmacia Annobón ya existía'}, con {result.created_stock_items} lotes nuevos.
              </span>
            </p>
          )}
          {error && (
            <p className="mt-3 flex items-start gap-2 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}