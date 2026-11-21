import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, CheckCheck, Upload, ListChecks, AlertTriangle, Package } from '@/components/icons/IconosPanel';
import { CATEGORIAS, normalizar } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';
import StockRow from './StockRow';
import SyncStatusBar from './SyncStatusBar';
import AddMedicamentosDialog from './AddMedicamentosDialog';
import EsencialesDialog from './EsencialesDialog';
import ImportStockDialog from './ImportStockDialog';
import { queueChange, flushStock } from '@/lib/stockSync';

const DIAS_VIEJO = 7;
const diasDesde = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : 999);

function aArray(res) {
  if (Array.isArray(res)) return res;
  return res?.items || [];
}

export default function MiStockPanel({ pharmacyId, onMutated }) {
  const [stock, setStock] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [categoria, setCategoria] = useState('todas');
  const [soloViejos, setSoloViejos] = useState(false);
  const [dialogo, setDialogo] = useState(null);
  const [confirmando, setConfirmando] = useState(false);
  const { toast } = useToast();

  const cargar = async () => {
    const [filas, cat] = await Promise.all([
      base44.entities.StockFarmacia.filter({ farmacia_id: pharmacyId }).catch(() => []),
      base44.entities.CatalogoMaestro.list().catch(() => []),
    ]);
    setStock(aArray(filas));
    setCatalogo(aArray(cat).filter((c) => c.activo !== false && c.es_prueba !== true));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, [pharmacyId]);

  const porId = useMemo(() => {
    const mapa = {};
    catalogo.forEach((c) => { mapa[c.id] = c; });
    return mapa;
  }, [catalogo]);

  const enStock = useMemo(() => new Set(stock.map((s) => s.medicamento_id)), [stock]);

  const resumen = useMemo(() => {
    const total = stock.length;
    const viejos = stock.filter((s) => diasDesde(s.fecha_actualizacion) > DIAS_VIEJO).length;
    const pct = total ? Math.round(((total - viejos) / total) * 100) : 0;
    return { total, viejos, pct };
  }, [stock]);

  const visibles = useMemo(() => {
    const q = normalizar(query);
    return stock
      .map((s) => ({ fila: s, med: porId[s.medicamento_id] }))
      .filter(({ fila, med }) => {
        if (categoria !== 'todas' && med?.categoria !== categoria) return false;
        if (soloViejos && diasDesde(fila.fecha_actualizacion) <= DIAS_VIEJO) return false;
        if (!q) return true;
        return [med?.nombre_comercial, ...(med?.principio_activo || []), ...(med?.sinonimos || [])]
          .some((v) => normalizar(v).includes(q));
      })
      .sort((a, b) => (a.med?.nombre_comercial || '').localeCompare(b.med?.nombre_comercial || ''));
  }, [stock, porId, query, categoria, soloViejos]);

  const cambiar = (fila, cambios) => {
    const actualizada = { ...fila, ...cambios, fecha_actualizacion: new Date().toISOString() };
    setStock((prev) => prev.map((s) => (s.id === fila.id ? actualizada : s)));
    queueChange({
      farmacia_id: pharmacyId,
      medicamento_id: fila.medicamento_id,
      stock_id: fila.id,
      disponible: actualizada.disponible,
      precio_xaf: actualizada.precio_xaf,
      fecha_actualizacion: actualizada.fecha_actualizacion,
    });
    flushStock().then(() => onMutated?.());
  };

  const confirmarTodo = async () => {
    if (!stock.length) return;
    setConfirmando(true);
    try {
      await base44.functions.invoke('confirmarStockActual', {});
      const ahora = new Date().toISOString();
      setStock((prev) => prev.map((s) => ({ ...s, fecha_actualizacion: ahora })));
      toast({ title: 'Todo tu stock figura como actualizado hoy' });
      onMutated?.();
    } catch {
      toast({ title: 'No se pudo confirmar el stock', variant: 'destructive' });
    } finally {
      setConfirmando(false);
    }
  };

  const recargar = () => { cargar(); onMutated?.(); };

  if (loading) {
    return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div>
      <div className="surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-foreground">
              Tu stock está al <span className="tabular-nums">{resumen.pct}%</span> actualizado
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {resumen.total === 0
                ? 'Todavía no has cargado medicamentos'
                : `${resumen.total} medicamento${resumen.total === 1 ? '' : 's'} · ${resumen.viejos} con más de ${DIAS_VIEJO} días`}
            </p>
          </div>
          <Button variant="outline" onClick={confirmarTodo} disabled={confirmando || !stock.length}>
            <CheckCheck className="h-4 w-4" /> {confirmando ? 'Confirmando…' : 'Confirmar todo como actual'}
          </Button>
        </div>

        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${resumen.pct}%` }} />
        </div>

        {resumen.viejos > 0 && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {resumen.viejos} producto{resumen.viejos === 1 ? '' : 's'} lleva{resumen.viejos === 1 ? '' : 'n'} más de {DIAS_VIEJO} días sin actualizar. Los ciudadanos los ven como «sin confirmar».
          </p>
        )}

        <SyncStatusBar />
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en mi stock…" className="h-11 pl-9" />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-11 flex-1 sm:flex-none" onClick={() => setDialogo('esenciales')}>
            <ListChecks className="h-4 w-4" /> Esenciales
          </Button>
          <Button variant="outline" className="h-11 flex-1 sm:flex-none" onClick={() => setDialogo('importar')}>
            <Upload className="h-4 w-4" /> Importar
          </Button>
          <Button className="h-11 flex-1 sm:flex-none" onClick={() => setDialogo('añadir')}>
            <Plus className="h-4 w-4" /> Añadir
          </Button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          aria-label="Filtrar por categoría"
        >
          <option value="todas">Todas las categorías</option>
          {CATEGORIAS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <button
          type="button"
          onClick={() => setSoloViejos((v) => !v)}
          className={`h-9 rounded-md border px-3 text-sm transition-colors ${
            soloViejos ? 'border-primary bg-primary/10 font-medium text-primary' : 'border-input text-muted-foreground hover:text-foreground'
          }`}
        >
          Sin actualizar +{DIAS_VIEJO} días
        </button>
        <span className="text-xs text-muted-foreground">{visibles.length} de {stock.length}</span>
      </div>

      {stock.length === 0 ? (
        <div className="surface mt-4 px-6 py-10 text-center">
          <Package className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-2 font-medium text-foreground">Tu stock está vacío</p>
          <p className="mt-1 text-sm text-muted-foreground">Empieza con la plantilla de esenciales o importa tu lista.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button onClick={() => setDialogo('esenciales')}><ListChecks className="h-4 w-4" /> Medicamentos esenciales</Button>
            <Button variant="outline" onClick={() => setDialogo('importar')}><Upload className="h-4 w-4" /> Importar CSV</Button>
          </div>
        </div>
      ) : visibles.length === 0 ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">Ningún medicamento coincide con los filtros.</p>
      ) : (
        <ul className="surface mt-4 divide-y divide-border">
          {visibles.map(({ fila, med }) => (
            <StockRow key={fila.id} fila={fila} med={med} onCambiar={(cambios) => cambiar(fila, cambios)} />
          ))}
        </ul>
      )}

      <AddMedicamentosDialog
        open={dialogo === 'añadir'}
        onOpenChange={(v) => { if (!v) setDialogo(null); }}
        catalogo={catalogo}
        enStock={enStock}
        onSaved={recargar}
      />
      <EsencialesDialog
        open={dialogo === 'esenciales'}
        onOpenChange={(v) => { if (!v) setDialogo(null); }}
        catalogo={catalogo}
        enStock={enStock}
        pharmacyId={pharmacyId}
        onSaved={recargar}
      />
      <ImportStockDialog
        open={dialogo === 'importar'}
        onOpenChange={(v) => { if (!v) setDialogo(null); }}
        catalogo={catalogo}
        pharmacyId={pharmacyId}
        onSaved={recargar}
      />
    </div>
  );
}