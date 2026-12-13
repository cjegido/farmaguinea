import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { CLAVES_ICONO, iconoDolencia } from '@/lib/dolencias';

const texto = (v) => (Array.isArray(v) ? v.join(', ') : '');
const lista = (v) => (v || '').split(',').map((t) => t.trim()).filter(Boolean);
const lineas = (v) => (v || '').split('\n').map((t) => t.trim()).filter(Boolean);

export default function DolenciaForm({ inicial, servicios = [], onSave, onCancel }) {
  const [f, setF] = useState({
    nombre: inicial?.nombre || '',
    nombre_corto: inicial?.nombre_corto || '',
    icono: inicial?.icono || 'bug',
    sinonimos: texto(inicial?.sinonimos),
    descripcion_corta: inicial?.descripcion_corta || '',
    sintomas_frecuentes: texto(inicial?.sintomas_frecuentes),
    servicios_relacionados: inicial?.servicios_relacionados || [],
    medicamentos_alivio: texto(inicial?.medicamentos_alivio),
    medicamentos_tratamiento: texto(inicial?.medicamentos_tratamiento),
    aviso_principal: inicial?.aviso_principal || '',
    aviso_urgencia: inicial?.aviso_urgencia || '',
    prevencion: (inicial?.prevencion || []).join('\n'),
    mostrar_en_portada: inicial?.mostrar_en_portada ?? true,
    orden: inicial?.orden ?? 99,
    activo: inicial?.activo !== false,
  });
  const [guardando, setGuardando] = useState(false);

  const set = (campo, valor) => setF((prev) => ({ ...prev, [campo]: valor }));

  const alternarServicio = (id) => {
    setF((prev) => ({
      ...prev,
      servicios_relacionados: prev.servicios_relacionados.includes(id)
        ? prev.servicios_relacionados.filter((s) => s !== id)
        : [...prev.servicios_relacionados, id],
    }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!f.nombre.trim()) return;
    setGuardando(true);
    try {
      await onSave({
        nombre: f.nombre.trim(),
        nombre_corto: f.nombre_corto.trim(),
        icono: f.icono,
        sinonimos: lista(f.sinonimos),
        descripcion_corta: f.descripcion_corta.trim(),
        sintomas_frecuentes: lista(f.sintomas_frecuentes),
        servicios_relacionados: f.servicios_relacionados,
        medicamentos_alivio: lista(f.medicamentos_alivio),
        medicamentos_tratamiento: lista(f.medicamentos_tratamiento),
        aviso_principal: f.aviso_principal.trim(),
        aviso_urgencia: f.aviso_urgencia.trim(),
        prevencion: lineas(f.prevencion),
        mostrar_en_portada: f.mostrar_en_portada,
        orden: Number(f.orden) || 99,
        activo: f.activo,
      });
    } finally {
      setGuardando(false);
    }
  };

  const campo = (etiqueta, clave, placeholder) => (
    <div>
      <label className="text-xs font-medium text-foreground" htmlFor={`dol-${clave}`}>{etiqueta}</label>
      <Input
        id={`dol-${clave}`}
        value={f[clave]}
        onChange={(e) => set(clave, e.target.value)}
        placeholder={placeholder}
        className="mt-1 h-10"
      />
    </div>
  );

  return (
    <form onSubmit={enviar} className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {campo('Nombre', 'nombre', 'Fiebre tifoidea')}
        {campo('Nombre corto', 'nombre_corto', 'Tifoidea')}
      </div>

      <div>
        <label className="text-xs font-medium text-foreground" htmlFor="dol-icono">Icono</label>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {CLAVES_ICONO.map((clave) => {
            const Icono = iconoDolencia(clave);
            return (
              <button
                key={clave}
                type="button"
                onClick={() => set('icono', clave)}
                aria-label={`Icono ${clave}`}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                  f.icono === clave ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'
                }`}
              >
                <Icono className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </div>

      {campo('Sinónimos (separados por comas)', 'sinonimos', 'tifus, salmonela, fiebre tifoidea')}
      {campo('Síntomas frecuentes (separados por comas)', 'sintomas_frecuentes', 'fiebre, dolor de barriga, cansancio')}
      {campo('Medicamentos de alivio (principios activos)', 'medicamentos_alivio', 'paracetamol, sales de rehidratacion oral')}
      {campo('Tratamiento (principios activos)', 'medicamentos_tratamiento', 'ciprofloxacino, azitromicina')}

      <div>
        <label className="text-xs font-medium text-foreground" htmlFor="dol-desc">Descripción corta</label>
        <textarea
          id="dol-desc"
          value={f.descripcion_corta}
          onChange={(e) => set('descripcion_corta', e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
      </div>

      <div>
        <p className="text-xs font-medium text-foreground">Servicios relacionados (tests)</p>
        <div className="mt-1 space-y-1">
          {servicios.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={f.servicios_relacionados.includes(s.id)}
                onChange={() => alternarServicio(s.id)}
                className="h-4 w-4"
              />
              {s.nombre}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-foreground" htmlFor="dol-aviso">Aviso principal</label>
        <textarea
          id="dol-aviso"
          value={f.aviso_principal}
          onChange={(e) => set('aviso_principal', e.target.value)}
          rows={3}
          className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-foreground" htmlFor="dol-urgencia">Señales de alarma</label>
        <textarea
          id="dol-urgencia"
          value={f.aviso_urgencia}
          onChange={(e) => set('aviso_urgencia', e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-foreground" htmlFor="dol-prevencion">Prevención (un consejo por línea)</label>
        <textarea
          id="dol-prevencion"
          value={f.prevencion}
          onChange={(e) => set('prevencion', e.target.value)}
          rows={4}
          className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={f.mostrar_en_portada} onCheckedChange={(v) => set('mostrar_en_portada', v)} />
          En portada
        </label>
        <label className="flex items-center gap-2 text-xs text-foreground">
          <Switch checked={f.activo} onCheckedChange={(v) => set('activo', v)} />
          Activa
        </label>
        <label className="flex items-center gap-2 text-xs text-foreground">
          Orden
          <Input
            type="number"
            value={f.orden}
            onChange={(e) => set('orden', e.target.value)}
            className="h-9 w-16"
            aria-label="Orden"
          />
        </label>
      </div>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={guardando}>Guardar</Button>
        <Button type="button" size="sm" variant="outline" onClick={onCancel}>Cancelar</Button>
      </div>
    </form>
  );
}