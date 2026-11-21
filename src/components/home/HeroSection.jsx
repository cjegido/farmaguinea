import { Link } from 'react-router-dom';

// Cabecera de la portada: titulo de 26px a la izquierda y el buscador debajo.
export default function HeroSection({ children }) {
  return (
    <section className="pt-1 lg:pt-10">
      <h1 className="text-left text-[26px] font-bold leading-[1.2] tracking-tight text-foreground lg:text-[32px]">
        ¿Qué medicamento buscas?
      </h1>
      <p className="mt-1 hidden max-w-[46ch] text-[15px] leading-[1.4] text-muted-foreground lg:block">
        Consulta qué farmacias lo tienen, compara precios y contacta directamente.
      </p>

      <div className="mt-4 lg:mt-6">{children}</div>

      <p className="mt-3 hidden text-[13px] text-muted-foreground lg:block">
        Gratis y sin registro · <Link to="/como-funciona" className="text-primary">Cómo funciona</Link>
      </p>
    </section>
  );
}