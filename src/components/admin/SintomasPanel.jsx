import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { SINTOMAS_INICIALES } from '@/lib/sintomas';
import { Plus, Save, Trash2, RefreshCw, Pencil } from '@/components/icons/IconosPanel';

const VACIO = { nombre: '', sinonimos: '', principios: '', aviso: '', orden: 99, activo: true };

const lista = (texto) => (texto || '').split(',').map((t) => t.trim()).filter(Boolean);

function aTexto(valor) {
  return Array.isArray(valor) ? valor.join(', ') : '';
}

export default function SintomasPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editando, setEditando] = useState(null);
  const [nuevo, setNuevo] = useState(VACIO);
  const { toast } = useToast();

  const cargar = async () => {
    setLoading(true);
    const data = await base44.entities.Sintoma.list().catch(() => []);
    setRows((data || []).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99)));
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  const guardar = async (row) => {
    try {
      await base44.entities.Sintoma.update(row.id, {
        nombre: row.nombre.trim(),
        sinonimos: lista(row.sinonimosTexto),
        principios: lista(row.principiosTexto),
        aviso: row.aviso || '',
        orden: Number(row.orden) || 99,
        activo: row.activo !== false,
      });
      toast({ title: 'Síntoma guardado' });
      setEditando(null);
      await cargar();
    } catch {
      toast({ title: 'No se pudo guardar', variant: 'destructive' });
    }
  };

  const borrar = async (row) => {
    if (!confirm(`¿Eliminar «${row.nombre}» de la búsqueda por síntoma?`)) return;
    try {
      await base44.entities.Sintoma.delete(row.id);
      await cargar();
    } catch {
      toast({ title: 'No se pudo eliminar', variant: 'destructive' });
    }
  };

  const crear = async () => {
    if (!nuevo.nombre.trim() || !lista(nuevo.principios).length) {
      toast({ title: 'Indica el síntoma y al menos un principio activo', variant: 'destructive' });
      return;
    }
    try {
      await base44.entities.Sintoma.create({
        nombre: nuevo.nombre.trim(),
        sinonimos: lista(nuevo.sinonimos),
        principios: lista(nuevo.principios),
        aviso: nuevo.aviso || '',
        orden: Number(nuevo.orden) || 99,
        activo: true,
      });
      setNuevo(VACIO);
      await cargar();
    } catch {
      toast({ title: 'No se pudo crear', variant: 'destructive' });
    }
  };

  const cargarIniciales = async () => {
    if (!confirm('Se añadirán los 8 síntomas iniciales. ¿Continuar?')) return;
    try {
      await base44.entities.Sintoma.bulkCreate(
        SINTOMAS_INICIALES.map((s) => ({ ...s, activo: true }))
      );
      await cargar();
    } catch {
      toast({ title: 'No se pudo cargar la tabla', variant: 'destructive' });
    }
  };

  if (loading) {
    return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />)}</div>;
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Búsqueda por síntoma</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Síntoma → sinónimos → principios activos recomendados, en orden. Nunca se muestran
            opioides, inyectables ni medicamentos con receta.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={cargar} aria-label="Recargar"><RefreshCw className="h-4 w-4" /></Button>
      </div>

      {rows.length === 0 && (
        <div className="surface mt-4 p-4 text-center">
          <p className="text-sm text-muted-foreground">La tabla está vacía y se usa la lista inicial del código.</p>
          <Button size="sm" className="mt-3" onClick={cargarIniciales}>Cargar los 8 síntomas iniciales</Button>
        </div>
      )}

      <div className="mt-4 space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="surface p-3">
            {editando === row.id ? (
              <div className="space-y-2">
                <Input value={row.nombre} onChange={(e) => setRows((p) => p.map((r) => (r.id === row.id ? { ...r, nombre: e.target.value } : r)))} placeholder="Síntoma" aria-label="Síntoma" />
                <Input value={row.sinonimosTexto ?? aTexto(row.sinonimos)} onChange={(e) => setRows((p) => p.map((r) => (r.id === row.id ? { ...r, sinonimosTexto: e.target.value } : r)))} placeholder="Sinónimos separados por comas" aria-label="Sinónimos" />
                <Input value={row.principiosTexto ?? aTexto(row.principios)} onChange={(e) => setRows((p) => p.map((r) => (r.id === row.id ? { ...r, principiosTexto: e.target.value } : r)))} placeholder="Principios activos en orden" aria-label="Principios activos" />
                <Input value={row.aviso || ''} onChange={(e) => setRows((p) => p.map((r) => (r.id === row.id ? { ...r, aviso: e.target.value } : r)))} placeholder="Aviso adicional (opcional)" aria-label="Aviso" />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => guardar(row)}><Save className="h-4 w-4" /> Guardar</Button>
                  <Button size="sm" variant="outline" onClick={() => { setEditando(null); cargar(); }}>Cancelar</Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    {row.nombre}
                    {row.activo === false && <span className="ml-2 text-[11px] font-normal text-muted-foreground">(desactivado)</span>}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{aTexto(row.principios)}</p>
                  {aTexto(row.sinonimos) && (
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground/80">{aTexto(row.sinonimos)}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Switch
                    checked={row.activo !== false}
                    onCheckedChange={async (v) => {
                      setRows((p) => p.map((r) => (r.id === row.id ? { ...r, activo: v } : r)));
                      await base44.entities.Sintoma.update(row.id, { activo: v }).catch(() => {});
                    }}
                    aria-label={`Activar ${row.nombre}`}
                  />
                  <Button size="sm" variant="ghost" onClick={() => setEditando(row.id)} aria-label={`Editar ${row.nombre}`}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => borrar(row)} aria-label={`Eliminar ${row.nombre}`}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="surface mt-4 p-3">
        <p className="text-sm font-semibold text-foreground">Añadir síntoma</p>
        <div className="mt-2 space-y-2">
          <Input value={nuevo.nombre} onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))} placeholder="Síntoma (ej: dolor de garganta)" aria-label="Nuevo síntoma" />
          <Input value={nuevo.sinonimos} onChange={(e) => setNuevo((n) => ({ ...n, sinonimos: e.target.value }))} placeholder="Sinónimos separados por comas" aria-label="Sinónimos del nuevo síntoma" />
          <Input value={nuevo.principios} onChange={(e) => setNuevo((n) => ({ ...n, principios: e.target.value }))} placeholder="Principios activos en orden" aria-label="Principios activos del nuevo síntoma" />
          <Input value={nuevo.aviso} onChange={(e) => setNuevo((n) => ({ ...n, aviso: e.target.value }))} placeholder="Aviso adicional (opcional)" aria-label="Aviso del nuevo síntoma" />
          <Button size="sm" onClick={crear}><Plus className="h-4 w-4" /> Añadir</Button>
        </div>
      </div>
    </div>
  );
}