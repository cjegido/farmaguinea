import { useState } from 'react';
import { Sparkles, Loader2, Wand2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

const SCHEMA = {
  type: 'object',
  properties: {
    medicine_name: { type: 'string' },
    generic_name: { type: 'string' },
    active_ingredient: { type: 'string' },
    concentration: { type: 'string' },
    forma_farmaceutica: { type: 'string', enum: ['comprimidos', 'capsulas', 'jarabe', 'crema', 'inyectable', 'otros'] },
    quantity: { type: 'number' },
    manufacturer: { type: 'string' },
  },
};

export default function NaturalLanguageAssistant({ medicines, onApply, existingItem }) {
  const { toast } = useToast();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInterpret = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `Eres un asistente de inventariado de farmacia. Interpreta esta instrucción en español y extrae los datos del medicamento. Instrucción: "${text}". Devuelve cantidad, nombre comercial, principio activo, concentración, forma farmacéutica y laboratorio si se mencionan. Usa null o cadena vacía para lo que no aparezca.`,
        response_json_schema: SCHEMA,
      });

      const parsed = res || {};
      // matching contra catálogo maestro
      let matched = null;
      const name = (parsed.medicine_name || '').toLowerCase();
      const active = (parsed.active_ingredient || '').toLowerCase();
      if (name || active) {
        matched = (medicines || []).find(m =>
          (name && m.name?.toLowerCase().includes(name)) ||
          (active && m.active_ingredient?.toLowerCase().includes(active))
        );
      }

      const draft = {
        med: {
          name: matched?.name || parsed.medicine_name || '',
          generic_name: matched?.generic_name || parsed.generic_name || '',
          active_ingredient: matched?.active_ingredient || parsed.active_ingredient || '',
          concentration: matched?.concentration || parsed.concentration || '',
          forma_farmaceutica: matched?.forma_farmaceutica || parsed.forma_farmaceutica || 'comprimidos',
          manufacturer: matched?.manufacturer || parsed.manufacturer || '',
        },
        lot: {
          quantity: parsed.quantity ?? '',
          price: existingItem?.price ?? '',
          expiry_date: existingItem?.expiry_date || '',
        },
        matched,
      };

      onApply(draft);
      toast({
        title: matched ? 'Coincidencia encontrada' : 'Borrador generado',
        description: matched ? matched.name : 'Revisa los campos antes de guardar',
      });
      setText('');
    } catch (err) {
      toast({ title: 'No se pudo interpretar', description: err?.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glow-card rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Wand2 className="h-4 w-4 text-teal-300" />
        <p className="text-sm font-semibold text-foreground">Asistente de inventariado</p>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Escribe una instrucción, ej: «Registrar 30 cajas de Ibuprofeno 600 mg»
      </p>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !loading) handleInterpret(); }}
          placeholder="Describe el alta de stock…"
          className="flex-1 h-10 rounded-lg bg-background/60 border border-teal-400/20 px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-teal-400/50"
        />
        <Button
          type="button"
          size="sm"
          onClick={handleInterpret}
          disabled={loading || !text.trim()}
          className="bg-teal-400 hover:bg-teal-300 text-slate-900 font-semibold"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}