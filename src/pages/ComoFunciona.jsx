import { Link } from 'react-router-dom';
import { usePageMeta } from '@/lib/seo';

const PASOS = [
  {
    titulo: 'Busca el medicamento',
    texto: 'Escribe el nombre comercial, el genérico o el principio activo. También puedes buscar por síntoma.',
  },
  {
    titulo: 'Compara farmacias',
    texto: 'Consulta cuáles lo tienen, su precio orientativo, el horario y la distancia desde donde estás.',
  },
  {
    titulo: 'Contacta y recoge',
    texto: 'Llama o escribe por WhatsApp a la farmacia y pasa a recoger tu pedido.',
  },
];

export default function ComoFunciona() {
  usePageMeta({
    title: 'Cómo funciona | FarmaGuinea',
    description: 'Busca un medicamento, compara farmacias de Guinea Ecuatorial y contacta directamente por teléfono o WhatsApp.',
  });

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-10 lg:px-0">
      <h1 className="pt-4 text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">Cómo funciona</h1>
      <p className="mt-2 text-[17px] leading-[1.4] text-muted-foreground">
        Encuentra tu medicamento sin recorrer la ciudad. Gratis y sin registro.
      </p>

      <ol className="mt-6">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="fila items-start">
            <span className="num w-5 shrink-0 pt-0.5 text-[15px] font-semibold text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold text-foreground">{p.titulo}</span>
              <span className="mt-1 block text-[15px] leading-[1.4] text-muted-foreground">{p.texto}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-6">
        <Link
          to="/"
          className="inline-flex h-12 items-center justify-center rounded-lg bg-primary px-6 text-[17px] font-semibold text-primary-foreground"
        >
          Buscar un medicamento
        </Link>
      </div>

      <p className="mt-8 border-t border-border pt-4 text-[15px]">
        <Link to="/publica" className="text-primary">¿Tienes una farmacia? Regístrala gratis ›</Link>
      </p>
    </div>
  );
}