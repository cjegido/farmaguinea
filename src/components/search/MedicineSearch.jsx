import { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ChevronRight, MessageCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { consolidateMedicines } from '@/lib/medicineDedupe';
import { medicineSubtitle } from '@/lib/medicineSanitize';
import { buscarMedicamentos, agrupar } from '@/lib/search';
import { normalizar } from '@/lib/catalogo';
import { timeAgo } from '@/lib/stockStatus';
import { leerRecientes, guardarReciente } from '@/lib/recientes';
import useDebounced from '@/hooks/useDebounced';
import { base44 } from '@/api/base44Client';
import RecetaBadge from '@/components/search/RecetaBadge';
import TestPaludismoCard from '@/components/search/TestPaludismoCard';
import InvitaFarmacia from '@/components/invitaciones/InvitaFarmacia';
import DolenciaCard from '@/components/dolencias/DolenciaCard';
import { buscarDolencia, medicamentosPorPrincipio, registrarEventoDolencia } from '@/lib/dolencias';
import { buscarServicio, categoriaMedicamentos } from '@/lib/servicios';
import { enlaceWhatsAppFarmaGuinea } from '@/lib/contacto';
import { registrarBusquedaCiudad } from '@/lib/metricas';

const xaf = (n) => Number(n || 0).toLocaleString('es-ES', { useGrouping: 'always' });

function rango(st) {
  if (!st || !st.count) return null;
  return st.min === st.max ? `${xaf(st.min)} XAF` : `${xaf(st.min)}–${xaf(st.max)} XAF`;
}

export default function MedicineSearch({ medicines, stats = {}, ciudad = '', selectedIds = [], onAdd, sintomas = null, onQuery, servicios = [], dolencias = [] }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [recientes, setRecientes] = useState([]);
  const [whatsapp, setWhatsapp] = useState('');
  const [enviado, setEnviado] = useState(false);
  const ref = useRef(null);
  const inputRef = useRef(null);

  // Al terminar la bienvenida, el cursor queda listo en el buscador
  useEffect(() => {
    const enfocar = () => inputRef.current?.focus();
    window.addEventListener('fg:focus-buscador', enfocar);
    return () => window.removeEventListener('fg:focus-buscador', enfocar);
  }, []);

  // 300 ms de espera: no se busca en cada pulsacion (ahorro de datos)
  const diferido = useDebounced(query, 300);
  const q = normalizar(diferido);
  const buscando = q.length >= 2;

  useEffect(() => { setRecientes(leerRecientes()); }, []);
  useEffect(() => { setActive(0); }, [q]);

  // Cifra real para las farmacias: una búsqueda por sesión y ciudad
  useEffect(() => {
    if (buscando) registrarBusquedaCiudad(ciudad);
  }, [buscando, ciudad]);

  // Dolencias comunes (paludismo, tifoidea, brucelosis…): mandan sobre el síntoma
  const dolencia = useMemo(() => buscarDolencia(diferido, dolencias), [diferido, dolencias]);
  const servicioTest = useMemo(() => {
    const ids = dolencia?.servicios_relacionados || [];
    return (servicios || []).find((s) => ids.includes(s.id)) || null;
  }, [dolencia, servicios]);
  // Solo venta libre y un único principio activo (fuera combinaciones)
  const alivioDolencia = useMemo(
    () => (dolencia ? medicamentosPorPrincipio(medicines, dolencia.medicamentos_alivio, { soloVentaLibre: true, soloSimple: true }) : []),
    [dolencia, medicines]
  );
  // Servicio que corresponde a lo escrito: "tensión" trae también los medicamentos
  // de hipertensión y "azúcar" los de diabetes.
  const categoriaServicio = useMemo(
    () => (buscando && !dolencia ? categoriaMedicamentos(buscarServicio(servicios, diferido)) : ''),
    [buscando, diferido, servicios, dolencia]
  );
  const tratamientoDolencia = useMemo(
    () => (dolencia ? medicamentosPorPrincipio(medicines, dolencia.medicamentos_tratamiento, { soloVentaLibre: false }) : []),
    [dolencia, medicines]
  );

  const { principales, alternativas, sintoma, avisos, hayResultados } = useMemo(() => {
    if (!buscando || dolencia) return { principales: [], alternativas: [], sintoma: null, avisos: [], hayResultados: false };
    const r = buscarMedicamentos(medicines, diferido, { sintomas, stats, categoria: categoriaServicio });
    const g = agrupar(r.resultados, medicines, stats, r.porSintoma ? 8 : 5);
    // Por sintoma manda el orden recomendado; si no, los que no tienen stock al final
    const orden = r.porSintoma ? g.principales : [...g.principales].sort((a, b) => {
      const ca = stats[a.id]?.count > 0 ? 1 : 0;
      const cb = stats[b.id]?.count > 0 ? 1 : 0;
      return cb - ca;
    });
    return {
      principales: consolidateMedicines(orden, stats, selectedIds),
      alternativas: g.alternativas,
      sintoma: r.sintoma,
      avisos: r.avisos,
      hayResultados: orden.length > 0,
    };
  }, [diferido, buscando, medicines, stats, selectedIds, sintomas, dolencia, categoriaServicio]);

  // Test rapido de paludismo: se ofrece antes de tratar la fiebre o el paludismo
  const testPaludismo = useMemo(
    () => (servicios || []).find((s) => /paludismo/i.test(s.nombre || '')) || null,
    [servicios]
  );
  const nombreSintoma = normalizar(sintoma?.nombre || '');
  const esFiebre = nombreSintoma === 'fiebre';

  // Estadística: búsquedas por dolencia y ciudad
  useEffect(() => {
    if (dolencia) registrarEventoDolencia(dolencia, ciudad, 'busqueda');
  }, [dolencia?.id, ciudad]);

  // Cualquier busqueda cuenta para el aviso de instalacion (haya o no stock)
  useEffect(() => {
    if (buscando) window.dispatchEvent(new CustomEvent('fg:busqueda-ok'));
  }, [buscando, q]);

  // La pagina usa el texto buscado para mostrar los servicios que coinciden
  useEffect(() => { onQuery?.(diferido); }, [diferido, onQuery]);

  useEffect(() => {
    const fuera = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, []);

  const add = (m) => {
    if (!m.es_sensible) setRecientes(guardarReciente(m.name, m.es_sensible));
    onAdd(m);
    setQuery('');
    setOpen(false);
    setWhatsapp('');
    setEnviado(false);
  };

  const onKeyDown = (e) => {
    const total = principales.length;
    if (!open || total === 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, total - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter') { e.preventDefault(); add(principales[active].medicine); }
    if (e.key === 'Escape') setOpen(false);
  };

  const pedirAviso = async (e) => {
    e.preventDefault();
    if (!whatsapp.trim()) return;
    try {
      await base44.entities.AvisoBusqueda.create({
        texto: query.trim(),
        ciudad: ciudad || '',
        whatsapp: whatsapp.trim(),
        estado: 'pendiente',
      });
    } catch { /* si falla, queda el boton de WhatsApp */ }
    setEnviado(true);
  };

  const preguntarWhatsapp = () => {
    const texto = `Hola FarmaGuinea, busco «${query.trim()}»${ciudad ? ` en ${ciudad}` : ''}. ¿Me ayudáis a encontrarlo?`;
    window.open(enlaceWhatsAppFarmaGuinea(texto), '_blank');
  };

  const fila = ({ key, medicine: m, stats: st }, i) => {
    const hasStock = st && st.count > 0;
    return (
      <button
        key={key}
        type="button"
        onMouseEnter={() => setActive(i)}
        onClick={() => add(m)}
        className={`fila px-3 ${i === active ? 'bg-muted' : ''}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold leading-tight text-foreground">{m.name}</span>
          <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">
            {medicineSubtitle(m) || 'Sin datos adicionales'}
          </span>
          {m.requires_prescription && <span className="mt-1 block"><RecetaBadge /></span>}
          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px]">
            <span className={`inline-flex items-center gap-1.5 ${hasStock ? 'text-primary' : 'text-muted-foreground'}`}>
              <span className="punto" aria-hidden="true" />
              {hasStock ? `Disponible en ${st.count} farmacia${st.count === 1 ? '' : 's'}${ciudad ? ` de ${ciudad}` : ''}` : 'Sin stock ahora'}
            </span>
            {st?.last && <span className="text-muted-foreground">· actualizado {timeAgo(st.last)}</span>}
          </span>
        </span>
        <span className="num shrink-0 text-right text-[15px] font-semibold text-foreground">
          {hasStock ? rango(st) : ''}
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
      </button>
    );
  };

  return (
    <div ref={ref} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Medicamento o síntoma (ej. paracetamol)"
          aria-label="Buscar medicamento"
          inputMode="search"
          autoComplete="off"
          enterKeyHint="search"
          className="h-[52px] rounded-lg border border-input bg-card pl-11 pr-11 text-base shadow-none focus-visible:border-2 focus-visible:border-primary focus-visible:ring-0"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setOpen(false); }}
            aria-label="Borrar"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {!query && recientes.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {recientes.slice(0, 6).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => { setQuery(t); setOpen(true); }}
              className="chip"
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {open && buscando && (
        <div className="sombra-flotante absolute z-30 mt-2 max-h-[70vh] w-full overflow-y-auto rounded-xl border border-border bg-popover">
          {dolencia ? (
            <>
              <DolenciaCard
                dolencia={dolencia}
                ciudad={ciudad}
                servicio={servicioTest}
                tratamiento={tratamientoDolencia}
              />
              {alivioDolencia.length > 0 && (
                <>
                  <div className="border-y border-border px-3 py-2">
                    <p className="rotulo">Para aliviar los síntomas</p>
                  </div>
                  {alivioDolencia.map((m, i) => fila({ key: m.id, medicine: m, stats: stats[m.id] }, i))}
                </>
              )}
            </>
          ) : (
          <>
          {sintoma && (
            <div className="aviso border-b border-border">
              {avisos.map((aviso) => (
                <p key={aviso} className="text-[15px] leading-[1.4]">{aviso}</p>
              ))}
            </div>
          )}

          {!hayResultados ? (
            <div className="p-4">
              <p className="text-sm font-semibold text-foreground">No lo encontramos.</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                ¿Quieres que te avisemos cuando una farmacia lo tenga?
              </p>

              {enviado ? (
                <p className="mt-3 rounded-lg bg-accent-soft p-2.5 text-[13px] font-medium text-primary">
                  Listo. Te escribiremos por WhatsApp en cuanto esté disponible.
                </p>
              ) : (
                <form onSubmit={pedirAviso} className="mt-3 flex gap-2">
                  <input
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    type="tel"
                    inputMode="tel"
                    placeholder="Tu WhatsApp (+240…)"
                    aria-label="Tu número de WhatsApp"
                    className="h-12 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base text-foreground"
                  />
                  <button
                    type="submit"
                    className="h-12 shrink-0 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
                  >
                    Avisadme
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={preguntarWhatsapp}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-input text-sm font-medium text-foreground"
              >
                <MessageCircle className="h-4 w-4 text-primary" /> Preguntar por WhatsApp a FarmaGuinea
              </button>

              <InvitaFarmacia ciudad={ciudad} variante="compacta" className="mt-3" />
            </div>
          ) : (
            <>
              {principales.map(fila)}

              {alternativas.length > 0 && (
                <>
                  <div className="border-y border-border px-3 py-2">
                    <p className="rotulo">Mismo principio activo (alternativas)</p>
                    <p className="mt-0.5 text-[13px] leading-[1.4] text-muted-foreground">
                      Mismo principio activo y dosis. Confirma siempre con tu farmacéutico.
                    </p>
                  </div>
                  {alternativas.map((m) => {
                    const st = stats[m.id];
                    const hasStock = st && st.count > 0;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => add(m)}
                        className="fila px-3"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold text-foreground">{m.name}</span>
                          <span className="block truncate text-[13px] text-muted-foreground">{medicineSubtitle(m)}</span>
                          {m.requires_prescription && <span className="mt-0.5 block"><RecetaBadge /></span>}
                        </span>
                        <span className="shrink-0 text-right text-[13px]">
                          {hasStock ? (
                            <span className="num font-semibold text-foreground">desde {xaf(st.min)} XAF</span>
                          ) : (
                            <span className="text-muted-foreground">Sin stock</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </>
              )}
            </>
          )}

          </>
          )}

          {esFiebre && hayResultados && (
            <>
              <TestPaludismoCard servicio={testPaludismo} variante="fiebre" />
              <Link
                to="/dolencias"
                className="block border-b border-border px-3 py-2.5 text-[13px] font-medium leading-[1.4] text-primary"
              >
                ¿La fiebre dura varios días? Puede ser paludismo, tifoidea u otra infección. Ver dolencias frecuentes
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}