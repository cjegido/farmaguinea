import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, Gift, Smartphone, MessageCircle, ArrowRight, Phone } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { usePageMeta } from '@/lib/seo';
import PrefieroQueMeLlamen from '@/components/invitaciones/PrefieroQueMeLlamen';
import { enlaceWhatsAppFarmaGuinea } from '@/lib/contacto';

const WA_DUDAS = enlaceWhatsAppFarmaGuinea('Hola FarmaGuinea, me han invitado y quiero saber más');

// Página de destino del enlace que comparte un cliente con su farmacia.
export default function Unete() {
  const [params] = useSearchParams();
  const codigo = (params.get('inv') || '').trim().toLowerCase();
  const [info, setInfo] = useState(null);
  const [llamada, setLlamada] = useState(false);

  usePageMeta({
    title: 'Únete gratis a FarmaGuinea | Más clientes para tu farmacia',
    description:
      'Un cliente te invita a FarmaGuinea: registra tu farmacia gratis y aparece en el buscador de medicamentos de Guinea Ecuatorial. Sin comisiones.',
  });

  useEffect(() => {
    base44.functions
      .invoke('invitaciones', { accion: 'info', codigo })
      .then((res) => setInfo(res?.data || null))
      .catch(() => setInfo({ valida: false, ciudad: '', busquedas_mes: 0 }));
  }, [codigo]);

  const ciudad = info?.ciudad || '';
  const lugar = ciudad || 'tu ciudad';

  const beneficios = [
    { icon: Users, texto: `Más clientes: os encuentran quienes buscan vuestros medicamentos en ${lugar}.` },
    { icon: Gift, texto: 'Gratis y sin comisiones.' },
    { icon: Smartphone, texto: 'Gestión fácil desde el móvil, en pocos minutos al día.' },
  ];

  return (
    <div className="mx-auto max-w-md px-4 pb-10 pt-5">
      {info?.valida && (
        <p className="border-l-2 border-primary pl-3 text-[15px] font-semibold text-foreground">
          Un cliente vuestro os invita a FarmaGuinea
        </p>
      )}

      <h1 className="mt-4 text-[26px] font-bold leading-[1.2] tracking-tight text-foreground">
        Únete gratis a FarmaGuinea
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Aparece en el buscador de medicamentos y deja que tus clientes te encuentren antes de salir de casa.
      </p>

      <ul className="mt-5 space-y-3">
        {beneficios.map(({ icon: Icon, texto }) => (
          <li key={texto} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Icon className="h-4 w-4 text-primary" />
            </span>
            <span className="text-sm leading-relaxed text-foreground">{texto}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        ¿Eres un laboratorio? También puedes unirte para que te encuentren quienes necesitan un análisis.
      </p>

      {info?.busquedas_mes >= 20 && (
        <p className="mt-5 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground">
          {info.busquedas_mes} personas buscaron medicamentos en {ciudad} este mes
        </p>
      )}

      <Link
        to={codigo ? `/publica?inv=${codigo}` : '/publica'}
        className="mt-6 flex h-12 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
      >
        Registrar mi farmacia gratis <ArrowRight className="h-4 w-4" />
      </Link>

      {!llamada && (
        <button
          type="button"
          onClick={() => setLlamada(true)}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-input text-sm font-medium text-foreground"
        >
          <Phone className="h-4 w-4" /> Prefiero que me llaméis
        </button>
      )}

      {llamada && <PrefieroQueMeLlamen ciudad={ciudad} codigo={codigo} />}

      <a
        href={WA_DUDAS}
        target="_blank"
        rel="noreferrer"
        className="mt-6 flex items-center justify-center gap-2 text-xs font-medium text-primary underline underline-offset-4"
      >
        <MessageCircle className="h-4 w-4" /> ¿Dudas? Escríbenos por WhatsApp
      </a>
    </div>
  );
}