import Icono from '@/components/icons/Icono';

const STEPS = [
  { icon: 'search', title: 'Busca el medicamento', text: 'Escribe el nombre comercial, el genérico o el principio activo.' },
  { icon: 'store', title: 'Compara farmacias', text: 'Consulta cuáles lo tienen, su precio orientativo y la distancia.' },
  { icon: 'phone-call', title: 'Contacta y recoge', text: 'Llama a la farmacia y pasa a recoger tu pedido.' },
];

export default function HowItWorks() {
  return (
    <section className="py-14 lg:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow">Cómo funciona</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground lg:text-3xl">
          Encuentra tu medicamento sin recorrer la ciudad
        </h2>
      </div>

      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="surface p-6">
            <div className="flex items-center gap-3">
              <span className="icono-tile icono-categoria">
                <Icono nombre={s.icon} size={26} />
              </span>
              <span className="text-sm font-medium text-muted-foreground">Paso {i + 1}</span>
            </div>
            <p className="mt-4 font-semibold text-foreground">{s.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}