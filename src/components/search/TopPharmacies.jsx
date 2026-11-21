import { useEffect, useMemo, useState } from 'react';
import { registrarEventos } from '@/lib/eventos';
import { useNavigate } from 'react-router-dom';
import { MapPin, BadgeCheck, Check, X, Clock, ArrowUpDown, SlidersHorizontal } from 'lucide-react';
import { haversineKm, formatDistance } from '@/lib/geo';
import { availabilityByPharmacy, formatXAF } from '@/lib/stockStatus';
import { openStatus, currentDuty } from '@/lib/openingHours';
import { estadoDe } from '@/lib/pharmacyEstado';
import OpenStatusBadge from '@/components/pharmacy/OpenStatusBadge';
import FilterSheet, { FILTROS_VACIOS } from '@/components/search/FilterSheet';
import InvitaFarmacia from '@/components/invitaciones/InvitaFarmacia';

const SORT_OPTIONS = [
  { value: 'distancia', label: 'Distancia' },
  { value: 'precio', label: 'Precio' },
];

function timeAgo(iso) {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  return `hace ${Math.floor(hrs / 24)} d`;
}

export default function TopPharmacies({ selectedMeds, stockItems, pharmacies, userLocation, locationStatus, locationSource, ciudad = '', barrio = '' }) {
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState('distancia');
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [abrirFiltros, setAbrirFiltros] = useState(false);

  const barrios = useMemo(
    () => [...new Set((pharmacies || []).map((p) => p.street).filter(Boolean))].sort(),
    [pharmacies]
  );

  const ranked = useMemo(() => {
    if (!selectedMeds || selectedMeds.length === 0) return [];
    const medIds = new Set(selectedMeds.map((m) => m.id));
    const pharmacyMap = {};
    (pharmacies || []).forEach((p) => { pharmacyMap[p.id] = p; });

    const byPharmacy = {};
    availabilityByPharmacy(stockItems).forEach((s) => {
      if (!medIds.has(s.medicine_id)) return;
      const cur = byPharmacy[s.pharmacy_id]?.[s.medicine_id];
      const better = !cur || (s.quantity > 0 && (cur.quantity <= 0 || s.price < cur.price)) || (cur.quantity <= 0 && s.quantity > 0);
      if (better) {
        if (!byPharmacy[s.pharmacy_id]) byPharmacy[s.pharmacy_id] = {};
        byPharmacy[s.pharmacy_id][s.medicine_id] = s;
      }
    });

    const list = Object.entries(byPharmacy).map(([pharmacyId, meds]) => {
      const p = pharmacyMap[pharmacyId];
      if (!p) return null;
      const covered = [];
      const missing = [];
      let totalPrice = 0;
      let totalVolume = 0;
      let latestUpdate = null;
      selectedMeds.forEach((m) => {
        const s = meds[m.id];
        if (s && s.quantity > 0) {
          covered.push(m);
          totalPrice += s.price;
          totalVolume += s.quantity;
          if (s.last_updated_by_pharmacy && (!latestUpdate || new Date(s.last_updated_by_pharmacy) > new Date(latestUpdate))) {
            latestUpdate = s.last_updated_by_pharmacy;
          }
        } else missing.push(m);
      });
      if (covered.length === 0) return null;
      let dist = Infinity;
      if (userLocation && p.latitude && p.longitude) {
        dist = haversineKm(userLocation.lat, userLocation.lon, p.latitude, p.longitude);
      }
      // Barrio elegido: mismo barrio, luego otros barrios de la ciudad
      const rankBarrio = !barrio ? 0 : p.street === barrio ? 0 : p.street ? 1 : 2;
      return { p, covered, missing, totalPrice, totalVolume, dist, coverage: covered.length, latestUpdate, rankBarrio };
    }).filter(Boolean);

    const hasDist = locationStatus === 'active';
    list.sort((a, b) => {
      // 1) mas productos disponibles, 2) abiertas ahora, 3) barrio, 4) distancia, 5) precio
      if (b.coverage !== a.coverage) return b.coverage - a.coverage;
      if (sortBy === 'precio') return a.totalPrice - b.totalPrice;
      const abiertaA = openStatus(a.p).status === 'open' ? 0 : 1;
      const abiertaB = openStatus(b.p).status === 'open' ? 0 : 1;
      if (abiertaA !== abiertaB) return abiertaA - abiertaB;
      if (a.rankBarrio !== b.rankBarrio) return a.rankBarrio - b.rankBarrio;
      if (hasDist && a.dist !== b.dist) return a.dist - b.dist;
      return a.totalPrice - b.totalPrice;
    });
    return list;
  }, [selectedMeds, stockItems, pharmacies, userLocation, locationStatus, sortBy, barrio]);

  const top = useMemo(() => {
    let lista = ranked;
    if (filtros.abierta) lista = lista.filter((r) => openStatus(r.p).status === 'open');
    if (filtros.guardia) lista = lista.filter((r) => !!currentDuty(r.p));
    if (filtros.verificada) lista = lista.filter((r) => r.p.verified || estadoDe(r.p) === 'verificada');
    if (filtros.precio) lista = lista.filter((r) => r.totalPrice <= filtros.precio);
    if (filtros.barrio) lista = lista.filter((r) => r.p.street === filtros.barrio);
    return lista.slice(0, 3);
  }, [ranked, filtros]);

  const filtrosActivos = [filtros.abierta, filtros.guardia, filtros.verificada, filtros.precio > 0, !!filtros.barrio].filter(Boolean).length;

  // Estadisticas de la farmacia: apariciones en el buscador y busquedas sin stock
  useEffect(() => {
    if (!top.length || !pharmacies?.length) return;
    const eventos = [];
    const conStock = new Set(top.map((t) => t.p.id));
    top.forEach(({ p, covered }) => {
      covered.forEach((m) => eventos.push({
        farmacia_id: p.id,
        tipo: 'aparicion_busqueda',
        medicamento_id: m.id,
        medicamento_nombre: m.name,
      }));
    });
    (selectedMeds || []).forEach((m) => {
      pharmacies
        .filter((p) => !conStock.has(p.id))
        .slice(0, 25)
        .forEach((p) => eventos.push({
          farmacia_id: p.id,
          tipo: 'busqueda_sin_stock',
          medicamento_id: m.id,
          medicamento_nombre: m.name,
        }));
    });
    registrarEventos(eventos);
  }, [top, selectedMeds, pharmacies]);

  if (!selectedMeds || selectedMeds.length === 0) return null;

  return (
    <section className="mt-5 rounded-xl border border-border bg-card p-4 shadow-sm lg:mt-10 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="eyebrow">Resultados</p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-foreground lg:text-2xl">
            Farmacias con disponibilidad
          </h2>
          {ciudad && <p className="mt-0.5 text-xs text-muted-foreground">en {ciudad}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAbrirFiltros(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtros{filtrosActivos > 0 ? ` (${filtrosActivos})` : ''}
          </button>
          <div className="flex items-center rounded-lg border border-border p-0.5">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setSortBy(opt.value)}
                className={`rounded-md px-2 py-1.5 text-[11px] transition-colors ${
                  sortBy === opt.value
                    ? 'bg-accent font-semibold text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <FilterSheet
        open={abrirFiltros}
        onOpenChange={setAbrirFiltros}
        filtros={filtros}
        setFiltros={setFiltros}
        barrios={barrios}
      />

      {top.length === 0 && (
        <div className="py-8 text-center">
          <p className="text-sm text-muted-foreground">
            {ranked.length === 0
              ? 'Ninguna farmacia tiene estos medicamentos ahora mismo.'
              : 'Ninguna farmacia cumple los filtros. Prueba a quitarlos.'}
          </p>
          {ranked.length === 0 && <InvitaFarmacia ciudad={ciudad} variante="compacta" className="mt-3" />}
        </div>
      )}

      <div>
        {top.map(({ p, covered, missing, totalPrice, dist, coverage, latestUpdate }, index) => (
          <button
            key={p.id}
            onClick={() => navigate(`/pharmacy/${p.id}?meds=${selectedMeds.map((m) => m.id).join(',')}`)}
            className="group flex w-full items-start gap-3 border-b border-border py-4 text-left transition-colors last:border-b-0 hover:bg-muted/50 lg:gap-6 lg:py-5"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold tabular-nums text-primary">
              {index + 1}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-snug text-foreground lg:text-base">
                  {p.name}
                </p>
                {p.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {p.street || p.city || p.address}
                </span>
                {locationSource === 'gps' && userLocation && dist !== Infinity && (
                  <span className="tabular-nums">{formatDistance(dist)}</span>
                )}
                <span className="tabular-nums">{coverage} de {selectedMeds.length}</span>
                {latestUpdate && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {timeAgo(latestUpdate)}
                  </span>
                )}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {covered.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1 text-[11px] text-foreground/75">
                    <Check className="h-3 w-3 text-primary" /> {m.name}
                  </span>
                ))}
                {missing.map((m) => (
                  <span key={m.id} className="inline-flex items-center gap-1 text-[11px] text-destructive/90">
                    <X className="h-3 w-3" /> {m.name}
                  </span>
                ))}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border/70 pt-2.5">
                <OpenStatusBadge pharmacy={p} showDetail={false} size="sm" />
                <div className="flex items-baseline gap-3">
                  <span className="text-sm font-semibold tabular-nums text-foreground">{formatXAF(totalPrice)}</span>
                  <span className="text-[11px] text-muted-foreground transition-colors group-hover:text-primary">
                    Ver farmacia →
                  </span>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}