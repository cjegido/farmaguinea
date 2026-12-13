import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Check, GitMerge, ImageIcon, X, Inbox } from '@/components/icons/IconosPanel';
import { etiqueta, FORMAS, normalizar } from '@/lib/catalogo';
import { useToast } from '@/components/ui/use-toast';

const ESTADO_CLASE = {
  pendiente: 'bg-amber-50 text-amber-800 ring-amber-200',
  aprobada: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  fusionada: 'bg-sky-50 text-sky-800 ring-sky-200',
  rechazada: 'bg-red-50 text-red-700 ring-red-200',
};

export default function SolicitudesMedicamentoPanel() {
  const [solicitudes, setSolicitudes] = useState([]);
  const [farmacias, setFarmacias] = useState({});
  const [catalogo, setCatalogo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verTodas, setVerTodas] = useState(false);
  const [fusionando, setFusionando] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [busy, setBusy] = useState(null);
  const { toast } = useToast();

  const cargar = async () => {
    setLoading(true);
    const [sol, far, cat] = await Promise.all([
      base44.entities.SolicitudMedicamento.list('-created_date').catch(() => []),
      base44.entities.Pharmacy.list().catch(() => []),
      base44.entities.CatalogoMaestro.list().catch(() => []),
    ]);
    setSolicitudes(sol || []);
    const map = {};
    (far || []).forEach((p) => { map[p.id] = p.name; });
    setFarmacias(map);
    setCatalogo((cat || []).filter((c) => c.activo !== false));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const revisar = async (solicitud, accion, medicamentoId) => {
    setBusy(solicitud.id);
    try {
      const res = await base44.functions.invoke('revisarSolicitudMedicamento', {
        solicitud_id: solicitud.id,
        accion,
        medicamento_id: medicamentoId,
      });
      const data = res?.data || res;
      if (data?.error) throw new Error(data.error);
      toast({ title: accion === 'aprobar' ? 'Solicitud aprobada' : accion === 'fusionar' ? 'Fusionada con el catálogo' : 'Solicitud rechazada' });
      setFusionando(null);
      setBusqueda('');
      await cargar();
    } catch {
      toast({ title: 'No se pudo procesar', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  const verFoto = async (uri) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri });
      window.open(signed_url, '_blank');
    } catch {
      toast({ title: 'No se pudo abrir la foto', variant: 'destructive' });
    }
  };

  const resultados = useMemo(() => {
    const q = normalizar(busqueda);
    if (!q) return catalogo.slice(0, 6);
    return catalogo
      .filter((c) => [c.nombre_comercial, ...(c.principio_activo || []), ...(c.sinonimos || [])]
        .some((v) => normalizar(v).includes(q)))
      .slice(0, 6);
  }, [busqueda, catalogo]);

  const visibles = verTodas ? solicitudes : solicitudes.filter((s) => s.estado === 'pendiente');

  if (loading) {
    return <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">Altas solicitadas por farmacias</h2>
          <p className="mt-1 text-sm text-muted-foreground">Aprueba como nuevo, fusiona con uno existente o rechaza.</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setVerTodas((v) => !v)}>
          {verTodas ? 'Ver solo pendientes' : 'Ver todas'}
        </Button>
      </div>

      {visibles.length === 0 ? (
        <div className="surface mt-4 px-6 py-10 text-center">
          <Inbox className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-2 font-medium text-foreground">Sin solicitudes pendientes</p>
          <p className="mt-1 text-sm text-muted-foreground">Las farmacias piden altas desde su inventario.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {visibles.map((s) => (
            <li key={s.id} className="surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{s.nombre_comercial}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[s.principio_activo, s.concentracion, etiqueta(FORMAS, s.forma)].filter(Boolean).join(' · ')}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {farmacias[s.farmacia_id] || 'Farmacia'} · {s.solicitante_email || 'sin correo'}
                  </p>
                  {s.notas && <p className="mt-1 text-xs text-foreground/80">«{s.notas}»</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${ESTADO_CLASE[s.estado] || ESTADO_CLASE.pendiente}`}>
                  {s.estado}
                </span>
              </div>

              {s.foto_url && (
                <Button variant="ghost" size="sm" className="mt-2" onClick={() => verFoto(s.foto_url)}>
                  <ImageIcon className="h-4 w-4" /> Ver foto
                </Button>
              )}

              {s.estado === 'pendiente' && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Button size="sm" disabled={busy === s.id} onClick={() => revisar(s, 'aprobar')}>
                    <Check className="h-4 w-4" /> Aprobar
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => { setFusionando(s.id); setBusqueda(''); }}>
                    <GitMerge className="h-4 w-4" /> Fusionar
                  </Button>
                  <Button size="sm" variant="ghost" className="text-red-600 hover:text-red-700" disabled={busy === s.id} onClick={() => revisar(s, 'rechazar')}>
                    <X className="h-4 w-4" /> Rechazar
                  </Button>
                </div>
              )}

              {fusionando === s.id && (
                <div className="mt-3 rounded-lg border border-border p-3">
                  <Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar el medicamento existente…" className="h-10" />
                  <ul className="mt-2 max-h-52 overflow-y-auto">
                    {resultados.map((c) => (
                      <li key={c.id}>
                        <button
                          onClick={() => revisar(s, 'fusionar', c.id)}
                          disabled={busy === s.id}
                          className="flex w-full items-center justify-between gap-2 border-b border-border px-1 py-2 text-left text-sm last:border-b-0 hover:bg-muted/60"
                        >
                          <span className="min-w-0 truncate text-foreground">{c.nombre_comercial}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{c.concentracion}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}