import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cargarServicios } from '@/lib/servicios';
import { cargarDolencias } from '@/lib/dolencias';
import { usePageMeta } from '@/lib/seo';

const CATEGORIAS = [
  { label: 'Paludismo', to: '/medicamentos?categoria=antipaludico' },
  { label: 'Fiebre y dolor', to: '/medicamentos?categoria=analgesico_fiebre' },
  { label: 'Antibióticos', to: '/medicamentos?categoria=antibiotico' },
  { label: 'Niños', to: '/medicamentos?categoria=pediatria' },
  { label: 'Diabetes', to: '/medicamentos?categoria=diabetes' },
  { label: 'Tensión', to: '/medicamentos?categoria=hipertension' },
  { label: 'Vitaminas', to: '/medicamentos?categoria=vitaminas' },
  { label: 'Rehidratación', to: '/medicamentos?categoria=rehidratacion' },
];

function Fila({ to, label, detalle }) {
  return (
    <Link to={to} className="fila">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-semibold leading-tight text-foreground">{label}</span>
        {detalle && <span className="mt-0.5 block truncate text-[15px] text-muted-foreground">{detalle}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
    </Link>
  );
}

// Todo lo que se puede buscar: categorías, servicios y dolencias, agrupado.
export default function Explorar() {
  const [servicios, setServicios] = useState([]);
  const [dolencias, setDolencias] = useState([]);
  usePageMeta({ title: 'Explorar | FarmaGuinea' });

  useEffect(() => {
    cargarServicios().then(setServicios).catch(() => {});
    cargarDolencias().then(setDolencias).catch(() => {});
  }, []);

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-8 lg:px-0">
      <h1 className="pt-4 text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">Explorar</h1>

      <section className="mt-6">
        <h2 className="rotulo mb-1">Medicamentos por categoría</h2>
        {CATEGORIAS.map((c) => <Fila key={c.to} {...c} />)}
      </section>

      <section className="mt-8">
        <h2 className="rotulo mb-1">Farmacias</h2>
        <Fila to="/farmacias" label="Todas las farmacias" detalle="Por ciudad y barrio" />
        <Fila to="/farmacias?guardia=1" label="Farmacias de guardia" detalle="Abiertas ahora mismo" />
      </section>

      {servicios.length > 0 && (
        <section className="mt-8">
          <h2 className="rotulo mb-1">Servicios</h2>
          {servicios.map((s) => (
            <Fila key={s.id} to={`/farmacias?servicio=${s.id}`} label={s.nombre} />
          ))}
        </section>
      )}

      {dolencias.length > 0 && (
        <section className="mt-8">
          <h2 className="rotulo mb-1">Dolencias frecuentes</h2>
          {dolencias.map((d) => (
            <Fila key={d.id} to={`/dolencias/${d.id}`} label={d.nombre_corto || d.nombre} detalle={d.descripcion_corta} />
          ))}
        </section>
      )}
    </div>
  );
}