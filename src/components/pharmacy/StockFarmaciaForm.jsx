import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Search, Check } from '@/components/icons/IconosPanel';
import { DISPONIBILIDAD, normalizar, etiqueta, FORMAS } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';

export default function StockFarmaciaForm({ pharmacyId, catalogo = [], editing = null, onSaved, onCancel }) {
  const [medicamentoId, setMedicamentoId] = useState(editing?.medicamento_id || '');
  const [query, setQuery] = useState('');
  const [disponible, setDisponible] = useState(editing?.disponible || 'si');
  const [precio, setPrecio] = useState(editing?.precio_xaf ?? '');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const seleccionado = catalogo.find((c) => c.id === medicamentoId);

  const resultados = useMemo(() => {
    const q = normalizar(query);
    if (!q) return catalogo.slice(0, 8);
    return catalogo
      .filter((c) => [c.nombre_comercial, ...(c.principio_activo || []), ...(c.sinonimos || [])]
        .some((v) => normalizar(v).includes(q)))
      .slice(0, 8);
  }, [catalogo, query]);

  const guardar = async () => {
    if (!medicamentoId) {
      toast({ title: 'Elige un medicamento del catálogo', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const user = await base44.auth.me().catch(() => null);
      const datos = {
        farmacia_id: pharmacyId,
        medicamento_id: medicamentoId,
        disponible,
        precio_xaf: Number(precio) || 0,
        fecha_actualizacion: new Date().toISOString(),
        actualizado_por: user?.email || '',
        origen: 'panel',
        es_prueba: false,
      };
      if (editing) {
        await base44.entities.StockFarmacia.update(editing.id, datos);
      } else {
        const previos = await base44.entities.StockFarmacia
          .filter({ farmacia_id: pharmacyId, medicamento_id: medicamentoId })
          .catch(() => []);
        if (previos.length) await base44.entities.StockFarmacia.update(previos[0].id, datos);
        else await base44.entities.StockFarmacia.create(datos);
      }
      toast({ title: editing ? 'Stock actualizado' : 'Medicamento añadido' });
      onSaved?.();
    } catch {
      toast({ title: 'No se pudo guardar', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {editing || seleccionado ? (
        <div className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5">
          <p className="text-sm font-semibold text-foreground">{seleccionado?.nombre_comercial || 'Medicamento'}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {[
              (seleccionado?.principio_activo || []).join(', '),
              seleccionado?.concentracion,
              etiqueta(FORMAS, seleccionado?.forma),
            ].filter(Boolean).join(' · ')}
          </p>
        </div>
      ) : (
        <div>
          <Label htmlFor="buscar-catalogo">Medicamento del catálogo</Label>
          <div className="relative mt-1.5">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="buscar-catalogo"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o principio activo…"
              className="h-11 pl-9"
            />
          </div>
          <ul className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-border">
            {resultados.length === 0 ? (
              <li className="px-3 py-4 text-center text-sm text-muted-foreground">
                No está en el catálogo. Usa «Solicitar alta».
              </li>
            ) : (
              resultados.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setMedicamentoId(c.id)}
                    className="flex w-full items-start gap-2 border-b border-border px-3 py-2.5 text-left last:border-b-0 hover:bg-muted/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{c.nombre_comercial}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[(c.principio_activo || []).join(', '), c.concentracion, etiqueta(FORMAS, c.forma)].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      <div>
        <Label>Disponibilidad</Label>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {DISPONIBILIDAD.map((d) => (
            <button
              key={d.value}
              type="button"
              onClick={() => setDisponible(d.value)}
              className={`rounded-lg border px-2 py-2 text-sm font-medium transition-colors ${
                disponible === d.value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {d.value === 'si' && <Check className="mr-1 inline h-3.5 w-3.5" />}
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="precio-xaf">Precio (XAF)</Label>
        <Input
          id="precio-xaf"
          type="number"
          min="0"
          inputMode="numeric"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          placeholder="Ej.: 3500"
          className="mt-1.5 h-11"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="button" onClick={guardar} disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </div>
  );
}