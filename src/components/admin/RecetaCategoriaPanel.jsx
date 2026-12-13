import { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { CATEGORIAS, etiqueta } from '@/lib/catalogo';
import { Loader2, Pill } from '@/components/icons/IconosPanel';

// Edición rápida de «requiere receta» para toda una categoría del catálogo
// maestro (por ejemplo, dejar todos los antipalúdicos iguales).
export default function RecetaCategoriaPanel() {
  const [rows, setRows] = useState([]);
  const [categoria, setCategoria] = useState('antipaludico');
  const [guardando, setGuardando] = useState(false);
  const { toast } = useToast();

  const cargar = async () => {
    const data = await base44.entities.CatalogoMaestro.list().catch(() => []);
    setRows(data || []);
  };

  useEffect(() => { cargar(); }, []);

  const grupos = useMemo(() => {
    const cuenta = {};
    rows.forEach((m) => {
      const c = m.categoria || 'otros';
      cuenta[c] = (cuenta[c] || 0) + 1;
    });
    return CATEGORIAS.filter((c) => cuenta[c.value]).map((c) => ({ ...c, total: cuenta[c.value] }));
  }, [rows]);

  const delGrupo = useMemo(
    () => rows.filter((m) => (m.categoria || 'otros') === categoria),
    [rows, categoria]
  );
  const conReceta = delGrupo.filter((m) => m.requiere_receta).length;

  const aplicar = async (valor) => {
    const ids = delGrupo.filter((m) => Boolean(m.requiere_receta) !== valor).map((m) => m.id);
    if (!ids.length) {
      toast({ title: 'Esa categoría ya está así' });
      return;
    }
    const nombre = etiqueta(CATEGORIAS, categoria);
    if (!window.confirm(`¿Poner «requiere receta» en ${valor ? 'sí' : 'no'} a ${ids.length} medicamento(s) de ${nombre}?`)) return;

    setGuardando(true);
    try {
      for (let i = 0; i < ids.length; i += 500) {
        await base44.entities.CatalogoMaestro.bulkUpdate(
          ids.slice(i, i + 500).map((id) => ({ id, requiere_receta: valor }))
        );
      }
      toast({ title: 'Actualizado', description: `${ids.length} medicamento(s) de ${nombre}` });
      await cargar();
    } catch {
      toast({ title: 'No se pudo actualizar', variant: 'destructive' });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="panel p-4">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Pill className="h-4 w-4 text-primary" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-foreground">Requiere receta por categoría</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Corrige de una vez toda una categoría del catálogo maestro.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {grupos.map((g) => (
          <button
            key={g.value}
            type="button"
            onClick={() => setCategoria(g.value)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              categoria === g.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border text-muted-foreground'
            }`}
          >
            {g.label} <span className="opacity-70">({g.total})</span>
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs text-foreground">
        <span className="font-semibold">{conReceta}</span> de {delGrupo.length} medicamentos de{' '}
        {etiqueta(CATEGORIAS, categoria).toLowerCase()} llevan «Requiere receta».
      </p>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          onClick={() => aplicar(true)}
          disabled={guardando || !delGrupo.length}
          className="h-11 flex-1"
        >
          {guardando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Marcar toda la categoría con receta
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => aplicar(false)}
          disabled={guardando || !delGrupo.length}
          className="h-11 flex-1"
        >
          Quitar la receta a toda la categoría
        </Button>
      </div>
    </section>
  );
}