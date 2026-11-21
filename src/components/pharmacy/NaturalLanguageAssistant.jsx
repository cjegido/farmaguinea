import { useState } from 'react';
import { Sparkles, Loader2, Wand2 } from '@/components/icons/IconosPanel';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

export default function NaturalLanguageAssistant({ onResult }) {
  const { toast } = useToast();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInterpret = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await base44.functions.invoke('lookupMedicine', { name: text.trim() });
      const data = res.data || res;
      if (data && data.found && data.medicine) {
        onResult({ ...data, search_term: text.trim() });
        toast({
          title: 'Medicamento identificado',
          description: 'Revisa los datos antes de confirmar',
        });
        setText('');
      } else {
        toast({ title: 'No identificado', description: 'Introduce los datos manualmente', variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: 'La identificación inteligente no está disponible ahora', description: err?.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface p-4">
      <div className="flex items-center gap-2 mb-2">
        <Wand2 className="h-4 w-4 text-primary" />
        <p className="text-sm font-semibold text-foreground">Identificar con IA</p>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Describe el medicamento, ej: «Paracetamol Cinfa 500 mg comprimidos»
      </p>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !loading) { e.preventDefault(); handleInterpret(); } }}
          placeholder="Describe el medicamento…"
          className="flex-1 h-10 rounded-lg bg-background/60 border border-primary/25 px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/25"
        />
        <Button
          type="button"
          size="sm"
          onClick={handleInterpret}
          disabled={loading || !text.trim()}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}