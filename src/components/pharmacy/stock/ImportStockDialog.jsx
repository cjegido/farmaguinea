import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Download, Upload, FileSpreadsheet, AlertTriangle } from '@/components/icons/IconosPanel';
import { normalizar } from '@/lib/catalogo';
import { candidatos } from '@/lib/catalogoMatch';
import { enviarSolicitudesAlta } from '@/lib/solicitudes';
import { useToast } from '@/components/ui/use-toast';

const PLANTILLA = 'nombre,principio activo,concentracion,precio,disponible\n'
  + 'Paracetamol,paracetamol,500 mg,1500,si\n'
  + 'Amoxicilina,amoxicilina,500 mg,2500,si\n'
  + 'Coartem,artemeter + lumefantrina,20/120 mg,4500,pocas\n';

function dividirLinea(linea, sep) {
  const salida = [];
  let actual = '';
  let comillas = false;
  for (let i = 0; i < linea.length; i += 1) {
    const ch = linea[i];
    if (ch === '"') {
      if (comillas && linea[i + 1] === '"') { actual += '"'; i += 1; } else comillas = !comillas;
    } else if (ch === sep && !comillas) {
      salida.push(actual); actual = '';
    } else actual += ch;
  }
  salida.push(actual);
  return salida.map((c) => c.trim());
}

function leerCsv(texto) {
  const lineas = texto.replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (lineas.length < 2) return [];
  const sep = lineas[0].includes(';') && !lineas[0].includes(',') ? ';' : ',';
  const cabecera = dividirLinea(lineas[0], sep).map(normalizar);
  const indice = (opciones, porDefecto) => {
    const i = cabecera.findIndex((h) => opciones.some((o) => h.includes(o)));
    return i >= 0 ? i : porDefecto;
  };
  const iNombre = indice(['nombre', 'medicamento', 'producto'], 0);
  const iPrincipio = indice(['principio'], 1);
  const iConc = indice(['concentracion', 'concentraci'], 2);
  const iPrecio = indice(['precio'], 3);
  const iDisponible = indice(['disponible', 'disponibilidad'], 4);

  return lineas.slice(1).map((linea) => {
    const c = dividirLinea(linea, sep);
    const precio = Number(String(c[iPrecio] || '').replace(',', '.').replace(/[^\d.]/g, ''));
    const disponible = normalizar(c[iDisponible] || 'si');
    return {
      nombre: c[iNombre] || '',
      principio_activo: c[iPrincipio] || '',
      concentracion: c[iConc] || '',
      precio_xaf: Number.isFinite(precio) ? Math.round(precio) : 0,
      disponible: disponible.startsWith('no') ? 'no' : disponible.startsWith('poc') ? 'pocas' : 'si',
    };
  }).filter((f) => f.nombre);
}

export default function ImportStockDialog({ open, onOpenChange, catalogo, pharmacyId, onSaved }) {
  const [filas, setFilas] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const descargarPlantilla = () => {
    const blob = new Blob([`\uFEFF${PLANTILLA}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla-stock-farmaguinea.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const alSubir = async (evento) => {
    const archivo = evento.target.files?.[0];
    if (!archivo) return;
    setError('');
    if (!/\.(csv|txt)$/i.test(archivo.name)) {
      setError('Guarda tu hoja de Excel como CSV y vuelve a subirla.');
      return;
    }
    const texto = await archivo.text();
    const leidas = leerCsv(texto);
    if (!leidas.length) {
      setError('No encontramos filas. Revisa que la primera fila sean los títulos de columna.');
      return;
    }
    setFilas(leidas.slice(0, 200).map((f, i) => ({ ...f, key: `${i}-${f.nombre}`, medId: '' })));
  };

  const conOpciones = useMemo(
    () => filas.map((f) => ({ ...f, opciones: candidatos(f, catalogo, 5) })),
    [filas, catalogo]
  );

  const asignados = conOpciones.filter((f) => f.medId);
  const sinAsignar = conOpciones.filter((f) => !f.medId);

  const confirmar = async () => {
    if (!asignados.length) return;
    setSaving(true);
    try {
      await base44.functions.invoke('importarStock', {
        origen: 'importacion',
        filas: asignados.map((f) => ({ medicamento_id: f.medId, disponible: f.disponible, precio_xaf: f.precio_xaf })),
      });
      toast({ title: `${asignados.length} medicamento${asignados.length === 1 ? '' : 's'} importado${asignados.length === 1 ? '' : 's'}` });
      onSaved?.();
      cerrar();
    } catch {
      toast({ title: 'No se pudo importar', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const pedirAltas = async () => {
    setSaving(true);
    try {
      const n = await enviarSolicitudesAlta(pharmacyId, sinAsignar, 'Enviada desde la importación de stock');
      toast({ title: `${n} solicitud${n === 1 ? '' : 'es'} de alta enviada${n === 1 ? '' : 's'}` });
    } catch {
      toast({ title: 'No se pudieron enviar las solicitudes', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const cerrar = () => {
    setFilas([]);
    setError('');
    onOpenChange(false);
  };

  const fijar = (key, campo, valor) => {
    setFilas((prev) => prev.map((f) => (f.key === key ? { ...f, [campo]: valor } : f)));
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) cerrar(); }}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Importar mi stock</DialogTitle>
          <DialogDescription>
            Sube tu lista en CSV y revisa el emparejamiento con el catálogo antes de guardar.
          </DialogDescription>
        </DialogHeader>

        {filas.length === 0 ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={descargarPlantilla}
              className="flex w-full items-center gap-3 rounded-lg border border-border px-4 py-3 text-left transition-colors hover:border-primary/40"
            >
              <Download className="h-5 w-5 text-primary" />
              <span>
                <span className="block text-sm font-medium text-foreground">Descargar plantilla</span>
                <span className="block text-xs text-muted-foreground">Columnas: nombre, principio activo, concentración, precio, disponible</span>
              </span>
            </button>

            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-input px-4 py-8 text-center hover:border-primary/50">
              <FileSpreadsheet className="h-7 w-7 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Subir archivo CSV</span>
              <span className="text-xs text-muted-foreground">Si tienes Excel, guárdalo como CSV antes de subirlo</span>
              <input type="file" accept=".csv,.txt,text/csv" className="hidden" onChange={alSubir} />
            </label>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{filas.length}</span> filas leídas ·{' '}
              <span className="font-semibold text-foreground">{asignados.length}</span> emparejadas
              {sinAsignar.length > 0 && <> · <span className="font-semibold text-amber-700">{sinAsignar.length} sin catálogo</span></>}
            </p>

            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {conOpciones.map((f) => (
                <li key={f.key} className={`rounded-lg border p-3 ${f.medId ? 'border-border' : 'border-amber-200 bg-amber-50/40'}`}>
                  <p className="text-sm font-medium text-foreground">{f.nombre}</p>
                  <p className="text-xs text-muted-foreground">{[f.principio_activo, f.concentracion].filter(Boolean).join(' · ')}</p>
                  <select
                    value={f.medId}
                    onChange={(e) => fijar(f.key, 'medId', e.target.value)}
                    className="mt-2 h-10 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="">— Sin asignar (solicitar alta) —</option>
                    {f.opciones.map((o) => (
                      <option key={o.med.id} value={o.med.id}>
                        {o.med.nombre_comercial}{o.med.concentracion ? ` · ${o.med.concentracion}` : ''}
                      </option>
                    ))}
                  </select>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Input
                      value={f.precio_xaf}
                      onChange={(e) => fijar(f.key, 'precio_xaf', Number(e.target.value.replace(/\D/g, '')) || 0)}
                      inputMode="numeric"
                      aria-label={`Precio de ${f.nombre}`}
                      placeholder="Precio XAF"
                      className="h-10 text-right tabular-nums"
                    />
                    <select
                      value={f.disponible}
                      onChange={(e) => fijar(f.key, 'disponible', e.target.value)}
                      aria-label={`Disponibilidad de ${f.nombre}`}
                      className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="si">Sí</option>
                      <option value="pocas">Pocas</option>
                      <option value="no">No</option>
                    </select>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex gap-2">
                <Button variant="ghost" onClick={cerrar}>Cancelar</Button>
                {sinAsignar.length > 0 && (
                  <Button variant="outline" onClick={pedirAltas} disabled={saving}>
                    Solicitar alta ({sinAsignar.length})
                  </Button>
                )}
              </div>
              <Button onClick={confirmar} disabled={saving || !asignados.length}>
                <Upload className="h-4 w-4" /> {saving ? 'Importando…' : `Importar ${asignados.length}`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}