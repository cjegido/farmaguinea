import { useCallback, useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Loader2, Plus, MapPin, UserRound, ShieldCheck, Inbox } from '@/components/icons/IconosPanel';
import { useToast } from '@/components/ui/use-toast';
import { estadoConfig, ESTADO_OPCIONES, estadoDe } from '@/lib/pharmacyEstado';
import FarmaciaDetalle from '@/components/admin/FarmaciaDetalle';
import AltaAsistidaDialog from '@/components/admin/AltaAsistidaDialog';
import AssignOwnerDialog from '@/components/admin/AssignOwnerDialog';

const SELECT_CLASS = 'h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground';

export default function FarmaciasPanel() {
  const { toast } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [estado, setEstado] = useState('todas');
  const [ciudad, setCiudad] = useState('todas');
  const [selected, setSelected] = useState(null);
  const [altaOpen, setAltaOpen] = useState(false);
  const [assigning, setAssigning] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await base44.entities.Pharmacy.list('-created_date', 300);
      const clean = (list || []).filter((p) => !p.es_prueba);
      setRows(clean);
      // Mantener abierta la ficha con sus datos actualizados
      setSelected((prev) => (prev ? clean.find((p) => p.id === prev.id) || null : null));
    } catch (err) {
      toast({ title: 'No se pudieron cargar las farmacias', description: err?.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const ciudades = useMemo(
    () => [...new Set(rows.map((p) => p.city).filter(Boolean))].sort(),
    [rows]
  );

  const visibles = useMemo(() => rows.filter((p) => {
    if (estado !== 'todas' && estadoDe(p) !== estado) return false;
    if (ciudad !== 'todas' && p.city !== ciudad) return false;
    return true;
  }), [rows, estado, ciudad]);

  const pendientes = rows.filter((p) => estadoDe(p) === 'pendiente').length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select value={estado} onChange={(e) => setEstado(e.target.value)} className={SELECT_CLASS} aria-label="Filtrar por estado">
          {ESTADO_OPCIONES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={ciudad} onChange={(e) => setCiudad(e.target.value)} className={SELECT_CLASS} aria-label="Filtrar por ciudad">
          <option value="todas">Todas las ciudades</option>
          {ciudades.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Button size="sm" className="ml-auto" onClick={() => setAltaOpen(true)}>
          <Plus className="h-4 w-4" /> Alta asistida
        </Button>
      </div>

      {pendientes > 0 && (
        <p className="mb-3 flex items-center gap-1.5 text-xs text-amber-700">
          <span className="h-2 w-2 rounded-full bg-amber-500" />
          {pendientes} farmacia{pendientes === 1 ? '' : 's'} pendiente{pendientes === 1 ? '' : 's'} de verificación
        </p>
      )}

      {loading ? (
        <div className="py-10 text-center">
          <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Cargando farmacias…</p>
        </div>
      ) : visibles.length === 0 ? (
        <div className="py-10 text-center">
          <Inbox className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            {rows.length === 0 ? 'Todavía no hay farmacias registradas.' : 'Ninguna farmacia coincide con el filtro.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibles.map((p) => {
            const cfg = estadoConfig(p);
            return (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/30"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <span className="text-sm font-bold text-primary">{p.name?.[0]?.toUpperCase() || '?'}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-foreground">{p.name}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${cfg.className}`}>
                        {cfg.label}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {[p.city, p.street].filter(Boolean).join(' · ') || 'Sin ubicación'}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                      <UserRound className="h-3 w-3" /> {p.owner_name || 'Titular sin indicar'}
                    </p>
                    {p.license_number && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <ShieldCheck className="h-3 w-3" /> Licencia {p.license_number}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <FarmaciaDetalle
          pharmacy={selected}
          onClose={() => setSelected(null)}
          onChanged={load}
          onAssignOwner={(p) => { setSelected(null); setAssigning(p); }}
        />
      )}

      <AltaAsistidaDialog open={altaOpen} onOpenChange={setAltaOpen} onDone={load} />

      {assigning && (
        <AssignOwnerDialog
          key={assigning.id}
          pharmacy={assigning}
          open
          onOpenChange={(v) => { if (!v) setAssigning(null); }}
          onDone={load}
        />
      )}
    </div>
  );
}