import { Search, ListChecks, PhoneCall } from 'lucide-react';

const STEPS = [
  {
    icon: Search,
    title: 'Busca el medicamento',
    text: 'Escribe el nombre comercial, el generico o el principio activo.',
  },
  {
    icon: ListChecks,
    title: 'Compara farmacias',
    text: 'Consulta cuales lo tienen, su precio orientativo y la distancia.',
  },
  {
    icon: PhoneCall,
    title: 'Contacta y recoge',
    text: 'Llama o escribe a la farmacia y pasa a recoger tu pedido.',
  },
];

export default function HowItWorks() {
  return (
    <section className="mb-10 lg:mb-16">
      <div className="text-center lg:text-left mb-6">
        <h2 className="text-lg lg:text-2xl font-bold text-foreground">Como funciona</h2>
        <p className="text-xs lg:text-sm text-muted-foreground mt-1.5">
          Tres pasos para encontrar tu medicamento sin dar vueltas por la ciudad.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-3 lg:gap-5">
        {STEPS.map((s, i) => (
          <div
            key={s.title}
            className="rounded-2xl border border-border bg-card/50 p-4 lg:p-6 flex items-start gap-3.5"
          >
            <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-teal-400/10 border border-teal-400/20 flex items-center justify-center shrink-0">
              <s.icon className="h-5 w-5 lg:h-6 lg:w-6 text-teal-300" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Paso {i + 1}
              </p>
              <p className="font-semibold text-foreground mt-1">{s.title}</p>
              <p className="text-xs lg:text-sm text-muted-foreground mt-1 leading-relaxed">
                {s.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}