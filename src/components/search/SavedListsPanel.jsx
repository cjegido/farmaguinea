import { useState } from 'react';
import Icono from '@/components/icons/Icono';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function SavedListsPanel({ savedLists, canSave, onSave, onLoad, onDelete }) {
  const [name, setName] = useState('');
  const [open, setOpen] = useState(false);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave(name.trim());
    setName('');
  };

  return (
    <div className="mt-4">
      <div className="flex items-center gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre de la lista (ej. Receta Dr.)"
          className="h-10 rounded-lg border-border bg-background"
        />
        <Button onClick={handleSave} disabled={!canSave || !name.trim()} size="sm" className="h-10 shrink-0 rounded-lg">
          <Icono nombre="save" size={18} /> Guardar
        </Button>
        {savedLists.length > 0 && (
          <Button onClick={() => setOpen(o => !o)} variant="outline" size="sm" className="h-10 shrink-0 rounded-lg">
            <Icono nombre="folder" size={18} /> Mis listas
          </Button>
        )}
      </div>
      {open && savedLists.length > 0 && (
        <div className="mt-2 space-y-2">
          {savedLists.map(l => (
            <div key={l.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{l.name}</p>
                <p className="text-[11px] text-muted-foreground">{(l.medicines || []).length} medicamentos</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button onClick={() => { onLoad(l); setOpen(false); }} size="sm" variant="ghost" className="h-8">
                  <Icono nombre="check" size={18} className="text-primary" /> Cargar
                </Button>
                <Button onClick={() => onDelete(l)} size="sm" variant="ghost" className="h-8" aria-label={`Eliminar ${l.name}`}>
                  <Icono nombre="trash" size={18} className="text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}