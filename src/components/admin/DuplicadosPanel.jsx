import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { CopyCheck, RefreshCw } from '@/components/icons/IconosPanel';
import { claveDuplicado, etiqueta, FORMAS } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';

function ficha(c) {
  return [ (c.principio_activo || []).join(', '), c.concentracion, etiqueta(FORMAS, c.forma), c.presentacion ]
    .filter(Boolean).join(' · ');
}

export default function DuplicadosPanel() {
  const [catalogo, setCatalogo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const { toast } = useToast();

  const cargar = async () => {
    setLoading(true);
    const rows = await base44.entities.CatalogoMaestro.list().catch(() => []);
    setCatalogo((rows || []).filter((c) => c.activo !== false));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const pares = useMemo(() => {
    const grupos = new Map();
    catalogo.forEach((c) => {
      const clave = claveDuplicado(c);
      if (!clave.split('|')[0]) return;
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(c);
    });
    const lista = [];
    grupos.forEach((registros, clave) => {
      if (registros.length < 2) return;
      for (let i = 0; i < registros.length; i += 1) {
        for (let j = i + 1; j < registros.length; j += 1) {
          lista.push({ clave, a: registros[i], b: registros[j] });
        }
      }
    });
    return lista;
  }, [catalogo]);

  const fusionar = async (conservar, eliminar) => {
    if (!confirm(`Se conservará «${conservar.nombre_comercial}» y se moverán sus stocks. «${eliminar.nombre_comercial}» quedará desactivado. ¿Continuar?`)) return;
    setBusy(eliminar.id);
    try {
      const res = await base44.functions.invoke('fusionarMedicamentos', {
        conservar_id: conservar.id,
        eliminar_id: eliminar.id,
      });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      toast({
        title: 'Medicamentos fusionados',
        description: `${data?.stocksMovidos || 0} stocks movidos, ${data?.stocksDuplicadosDescartados || 0} duplicados descartados.`,
      });
      await cargar();
    } catch {
      toast({ title: 'No se pudo fusionar', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Posibles duplicados</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Mismo principio activo, concentración y forma. Elige qué registro se conserva: los stocks del otro se mueven automáticamente.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={cargar}><RefreshCw className="h-4 w-4" /></Button>
      </div>

      {pares.length === 0 ? (
        <div className="surface mt-4 px-6 py-10 text-center">
          <CopyCheck className="mx-auto h-8 w-8 text-primary/60" />
          <p className="mt-2 font-medium text-foreground">No hay duplicados</p>
          <p className="mt-1 text-sm text-muted-foreground">El catálogo está limpio con los criterios actuales.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-muted-foreground">{pares.length} par{pares.length === 1 ? '' : 'es'} a revisar</p>
          {pares.map(({ a, b }) => (
            <div key={`${a.id}-${b.id}`} className="surface p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {[a, b].map((c) => (
                  <div key={c.id} className="rounded-lg border border-border p-3">
                    <p className="text-sm font-semibold text-foreground">{c.nombre_comercial}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{ficha(c)}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground/80">{c.laboratorio || 'Sin laboratorio'}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 w-full"
                      disabled={busy !== null}
                      onClick={() => fusionar(c, c.id === a.id ? b : a)}
                    >
                      Conservar este
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}