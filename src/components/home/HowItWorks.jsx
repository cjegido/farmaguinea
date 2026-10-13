const STEPS = [
  {
    title: 'Busca el medicamento',
    text: 'Escribe el nombre comercial, el generico o el principio activo.',
  },
  {
    title: 'Compara farmacias',
    text: 'Consulta cuales lo tienen, su precio orientativo y la distancia.',
  },
  {
    title: 'Contacta y recoge',
    text: 'Llama o escribe a la farmacia y pasa a recoger tu pedido.',
  },
];

export default function HowItWorks() {
  return (
    <section className="mb-14 border-t border-border pt-10 lg:mb-24 lg:pt-14">
      <p className="eyebrow">Como funciona</p>
      <h2 className="font-display mt-3 max-w-xl text-xl font-medium tracking-[-0.01em] text-foreground lg:text-[1.75rem]">
        Tres pasos para encontrar tu medicamento sin dar vueltas por la ciudad
      </h2>

      <ol className="mt-9 grid gap-8 lg:grid-cols-3 lg:gap-10">
        {STEPS.map((s, i) => (
          <li key={s.title} className="lg:border-l lg:border-border lg:pl-6">
            <p className="font-display text-2xl tabular-nums text-primary lg:text-[1.75rem]">
              {String(i + 1).padStart(2, '0')}
            </p>
            <p className="mt-3 font-medium text-foreground">{s.title}</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}