import { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { Search, Trash2, Plus, Brain, TrendingUp, Database, Loader2, Ban, CheckCircle2 } from 'lucide-react';

const SOURCE_LABELS = {
  local_database: 'Catálogo local',
  synonym: 'Sinónimo aprendido',
  rxnorm: 'RxNorm (NIH)',
  openfda: 'openFDA (FDA)',
  upcitemdb: 'UPCitemdb',
  openfoodfacts: 'Open Food Facts',
  ai: 'Inteligencia Artificial',
  manual: 'Entrada manual',
};

const EXTERNAL_SOURCES = ['rxnorm', 'openfda', 'upcitemdb', 'openfoodfacts', 'ai'];

function rateColor(rate) {
  if (rate >= 0.7) return 'text-emerald-400';
  if (rate >= 0.4) return 'text-amber-400';
  return 'text-red-400';
}

function rateBg(rate) {
  if (rate >= 0.7) return 'bg-emerald-400';
  if (rate >= 0.4) return 'bg-amber-400';
  return 'bg-red-400';
}

export default function LearningPanel() {
  const { toast } = useToast();
  const [tab, setTab] = useState('synonyms');
  const [synonyms, setSynonyms] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [newTerm, setNewTerm] = useState('');
  const [newMedicineId, setNewMedicineId] = useState('');
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [synRes, srcRes] = await Promise.all([
        base44.entities.MedicineSynonym.filter({}, { sort: '-confirmed_count', limit: 100 }),
        base44.entities.SourceHit.filter({}),
      ]);
      setSynonyms(synRes.items || synRes || []);
      setSources(srcRes || []);
    } catch (err) {
      toast({ title: 'Error al cargar datos', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const filteredSynonyms = (synonyms || []).filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (s.term || '').toLowerCase().includes(q) || (s.medicine_id || '').includes(q);
  });

  const deleteSynonym = async (id) => {
    if (!confirm('¿Eliminar este sinónimo?')) return;
    try {
      await base44.entities.MedicineSynonym.delete(id);
      toast({ title: 'Sinónimo eliminado' });
      load();
    } catch {
      toast({ title: 'Error al eliminar', variant: 'destructive' });
    }
  };

  const addSynonym = async () => {
    if (!newTerm.trim() || !newMedicineId.trim()) {
      toast({ title: 'Faltan datos', description: 'Término e ID de medicamento son obligatorios', variant: 'destructive' });
      return;
    }
    setAdding(true);
    try {
      const normalized = newTerm.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
      await base44.entities.MedicineSynonym.create({
        term: newTerm.trim(),
        term_normalized: normalized,
        medicine_id: newMedicineId.trim(),
        confirmed_count: 1,
      });
      toast({ title: 'Sinónimo añadido' });
      setNewTerm('');
      setNewMedicineId('');
      load();
    } catch (err) {
      toast({ title: 'Error al añadir', description: err?.message, variant: 'destructive' });
    } finally {
      setAdding(false);
    }
  };

  const toggleBlock = async (src) => {
    try {
      await base44.entities.SourceHit.update(src.id, { blocked: !src.blocked });
      toast({ title: src.blocked ? 'Fuente reactivada' : 'Fuente bloqueada' });
      load();
    } catch {
      toast({ title: 'Error', variant: 'destructive' });
    }
  };

  // Calcular orden dinamico
  const orderedExternal = EXTERNAL_SOURCES.map(name => {
    const stat = sources.find(s => s.source === name);
    const hits = stat?.hits || 0;
    const confirmed = stat?.confirmed_hits || 0;
    const rate = hits > 0 ? confirmed / hits : 0;
    return { name, ...stat, hits, confirmed, rate };
  }).sort((a, b) => b.confirmed - a.confirmed);

  return (
    <div className="space-y-4">
      {/* Tabs internos */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('synonyms')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'synonyms' ? 'bg-teal-400/15 text-teal-300 border border-teal-400/30' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Brain className="h-4 w-4 inline mr-1.5" /> Sinónimos ({synonyms.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sources')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'sources' ? 'bg-teal-400/15 text-teal-300 border border-teal-400/30' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <TrendingUp className="h-4 w-4 inline mr-1.5" /> Fuentes
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-teal-400" />
        </div>
      ) : tab === 'synonyms' ? (
        <div className="space-y-4">
          {/* Buscador */}
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar sinónimo..."
              className="pl-9"
            />
          </div>

          {/* Añadir sinónimo manual */}
          <div className="glow-card rounded-xl p-4 space-y-3">
            <p className="text-xs font-semibold text-teal-300 uppercase tracking-wide flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Añadir sinónimo manual
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
              <Input value={newTerm} onChange={e => setNewTerm(e.target.value)} placeholder="Término (ej: gripex)" />
              <Input value={newMedicineId} onChange={e => setNewMedicineId(e.target.value)} placeholder="ID del medicamento" />
              <Button onClick={addSynonym} disabled={adding} size="sm" className="bg-teal-400 hover:bg-teal-300 text-slate-900 font-semibold">
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Lista de sinónimos */}
          {filteredSynonyms.length === 0 ? (
            <div className="text-center py-8">
              <Database className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                {search ? 'Sin resultados' : 'Aún no hay sinónimos aprendidos. Se crearán automáticamente cuando los farmacéuticos confirmen identificaciones.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredSynonyms.map(s => (
                <div key={s.id} className="glow-card rounded-xl p-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{s.term}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      → {s.medicine_id?.substring(0, 12)}... · {s.confirmed_count || 1} confirmaciones
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300 hover:bg-red-500/10 shrink-0" onClick={() => deleteSynonym(s.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground mb-2">
            Las fuentes se prueban en orden de tasa de acierto. El catálogo local y los sinónimos siempre tienen prioridad.
          </p>
          {orderedExternal.map((src, i) => (
            <div key={src.name} className="glow-card rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-teal-400/10 flex items-center justify-center text-xs font-bold text-teal-300">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-medium text-foreground">{SOURCE_LABELS[src.name] || src.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {src.confirmed} confirmaciones / {src.hits} intentos
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className={`text-lg font-bold ${rateColor(src.rate)}`}>
                      {src.hits > 0 ? `${Math.round(src.rate * 100)}%` : '—'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleBlock(src)}
                    className={src.blocked ? 'text-red-400 hover:bg-red-500/10' : 'text-muted-foreground'}
                  >
                    {src.blocked ? <Ban className="h-4 w-4 mr-1" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
                    {src.blocked ? 'Bloqueada' : 'Activa'}
                  </Button>
                </div>
              </div>
              {/* Barra de progreso */}
              <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                <div
                  className={`h-full ${rateBg(src.rate)} transition-all`}
                  style={{ width: `${Math.max(src.rate * 100, 2)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}