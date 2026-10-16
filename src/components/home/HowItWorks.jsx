import { Search, Store, Phone } from 'lucide-react';

const STEPS = [
  { icon: Search, title: 'Busca el medicamento', text: 'Escribe el nombre comercial, el genérico o el principio activo.' },
  { icon: Store, title: 'Compara farmacias', text: 'Consulta cuáles lo tienen, su precio orientativo y la distancia.' },
  { icon: Phone, title: 'Contacta y recoge', text: 'Llama a la farmacia y pasa a recoger tu pedido.' },
];

export default function HowItWorks() {
  return (
    <section className="border-t border-border py-14 lg:py-20">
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
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                <s.icon className="h-5 w-5 text-primary" />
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
