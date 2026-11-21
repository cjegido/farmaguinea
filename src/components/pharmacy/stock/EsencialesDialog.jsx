import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Check, AlertTriangle } from '@/components/icons/IconosPanel';
import { normalizar } from '@/lib/catalogo';
import { esencialesComoFilas } from '@/lib/esenciales';
import { mejorCoincidencia } from '@/lib/catalogoMatch';
import { enviarSolicitudesAlta } from '@/lib/solicitudes';
import { useToast } from '@/components/ui/use-toast';

export default function EsencialesDialog({ open, onOpenChange, catalogo, enStock, pharmacyId, onSaved }) {
  const filas = useMemo(() => esencialesComoFilas(), []);
  const emparejadas = useMemo(
    () => filas.map((f) => ({ ...f, med: mejorCoincidencia(f, catalogo)?.med || null })),
    [filas, catalogo]
  );
  const [query, setQuery] = useState('');
  const [marcados, setMarcados] = useState({});
  const [saving, setSaving] = useState(false);
  const [faltantes, setFaltantes] = useState(null);
  const { toast } = useToast();

  const visibles = useMemo(() => {
    const q = normalizar(query);
    return emparejadas.filter((f) => !q || normalizar(`${f.nombre} ${f.principio_activo} ${f.concentracion}`).includes(q));
  }, [emparejadas, query]);

  const alternar = (fila) => {
    if (fila.med && enStock.has(fila.med.id)) return;
    setMarcados((prev) => {
      const copia = { ...prev };
      if (copia[fila.key]) delete copia[fila.key];
      else copia[fila.key] = '';
      return copia;
    });
  };

  const seleccionados = emparejadas.filter((f) => marcados[f.key] !== undefined);

  const guardar = async () => {
    const conCatalogo = seleccionados.filter((f) => f.med);
    const sinCatalogo = seleccionados.filter((f) => !f.med);
    if (!conCatalogo.length && !sinCatalogo.length) return;
    setSaving(true);
    try {
      if (conCatalogo.length) {
        await base44.functions.invoke('importarStock', {
          origen: 'panel',
          filas: conCatalogo.map((f) => ({
            medicamento_id: f.med.id,
            disponible: 'si',
            precio_xaf: Number(String(marcados[f.key]).replace(',', '.')) || 0,
          })),
        });
      }
      if (sinCatalogo.length) {
        setFaltantes(sinCatalogo);
        toast({ title: `${conCatalogo.length} añadidos`, description: `${sinCatalogo.length} no están en el catálogo todavía.` });
      } else {
        toast({ title: `${conCatalogo.length} medicamento${conCatalogo.length === 1 ? '' : 's'} añadido${conCatalogo.length === 1 ? '' : 's'}` });
        cerrar();
      }
      setMarcados({});
      onSaved?.();
    } catch {
      toast({ title: 'No se pudo guardar', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const cerrar = () => {
    setFaltantes(null);
    setQuery('');
    onOpenChange(false);
  };

  const pedirAltas = async () => {
    setSaving(true);
    try {
      const n = await enviarSolicitudesAlta(pharmacyId, faltantes, 'Enviada desde la plantilla de medicamentos esenciales');
      toast({ title: `${n} solicitud${n === 1 ? '' : 'es'} de alta enviada${n === 1 ? '' : 's'}` });
      cerrar();
    } catch {
      toast({ title: 'No se pudieron enviar las solicitudes', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) cerrar(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Medicamentos esenciales</DialogTitle>
          <DialogDescription>
            Marca lo que tienes ahora mismo y pon el precio. Son los medicamentos más habituales en Guinea Ecuatorial.
          </DialogDescription>
        </DialogHeader>

        {faltantes ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> {faltantes.length} no están en el catálogo</p>
              <p className="mt-1 text-xs">Puedes pedir su alta y administración los añadirá al catálogo maestro.</p>
            </div>
            <ul className="max-h-52 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
              {faltantes.map((f) => (
                <li key={f.key} className="px-3 py-2">
                  <span className="font-medium text-foreground">{f.nombre}</span>
                  <span className="ml-1 text-xs text-muted-foreground">{f.concentracion}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={cerrar}>Ahora no</Button>
              <Button onClick={pedirAltas} disabled={saving}>{saving ? 'Enviando…' : 'Solicitar alta'}</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en la lista…" className="h-11 pl-9" />
            </div>

            <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">
              {visibles.map((f) => {
                const yaEsta = f.med && enStock.has(f.med.id);
                const marcado = marcados[f.key] !== undefined;
                return (
                  <li key={f.key} className={`px-3 py-2.5 ${yaEsta ? 'opacity-50' : ''}`}>
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => alternar(f)}
                        disabled={yaEsta}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          marcado ? 'border-primary bg-primary text-primary-foreground' : 'border-input'
                        }`}
                        aria-label={`Marcar ${f.nombre}`}
                      >
                        {marcado && <Check className="h-3.5 w-3.5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">{f.nombre} <span className="font-normal text-muted-foreground">{f.concentracion}</span></p>
                        <p className="truncate text-xs text-muted-foreground">
                          {yaEsta ? 'Ya está en tu stock' : f.med ? `Catálogo: ${f.med.nombre_comercial}` : 'No está en el catálogo'}
                        </p>
                      </div>
                      {marcado && (
                        <Input
                          value={marcados[f.key]}
                          onChange={(e) => setMarcados((prev) => ({ ...prev, [f.key]: e.target.value }))}
                          inputMode="numeric"
                          placeholder="XAF"
                          aria-label={`Precio de ${f.nombre}`}
                          className="h-9 w-20 text-right tabular-nums"
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{seleccionados.length} marcado{seleccionados.length === 1 ? '' : 's'}</p>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={cerrar}>Cancelar</Button>
                <Button onClick={guardar} disabled={saving || !seleccionados.length}>
                  {saving ? 'Guardando…' : 'Añadir a mi stock'}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}