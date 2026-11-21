import { Share, Download, MoreVertical, Plus, MessageCircle } from 'lucide-react';
import { usePageMeta } from '@/lib/seo';
import { enlaceWhatsAppElegirContacto } from '@/lib/invitaciones';

const PASOS_ANDROID = [
  { icon: MoreVertical, title: 'Abre el menú del navegador', text: 'Los tres puntos arriba a la derecha en Chrome.' },
  { icon: Download, title: 'Toca «Instalar aplicación»', text: 'O «Añadir a pantalla de inicio».' },
  { icon: Plus, title: 'Confirma', text: 'FarmaGuinea aparecerá junto a tus otras apps.' },
];

const PASOS_IPHONE = [
  { icon: Share, title: 'Pulsa Compartir', text: 'El botón del cuadrado con la flecha, abajo.' },
  { icon: Plus, title: 'Elige «Añadir a pantalla de inicio»', text: 'Desliza la lista de opciones.' },
  { icon: Download, title: 'Toca «Añadir»', text: 'Ya puedes abrir FarmaGuinea como una app.' },
];

function Pasos({ titulo, pasos }) {
  return (
    <section className="mt-5">
      <h2 className="text-sm font-semibold text-foreground">{titulo}</h2>
      <ol className="mt-2 space-y-2">
        {pasos.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-3 rounded-xl border border-border bg-card p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-bold text-primary">
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Icon className="h-4 w-4 text-primary" /> {title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Instalar() {
  usePageMeta({
    title: 'Instalar FarmaGuinea en tu móvil | FarmaGuinea',
    description: 'Instala FarmaGuinea en tu teléfono: ocupa poco, abre al instante y funciona sin internet para buscar medicamentos.',
  });

  const compartir = async () => {
    const url = window.location.origin;
    const texto = 'Instala FarmaGuinea en tu móvil para encontrar medicamentos sin conexión:';
    try {
      if (navigator.share) await navigator.share({ title: 'FarmaGuinea', text: texto, url });
      else window.open(enlaceWhatsAppElegirContacto(`${texto} ${url}`), '_blank');
    } catch { /* cancelado */ }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-8 pt-4">
      <div className="flex items-center gap-3">
        <img src="/icon-192.png" alt="" className="h-14 w-14 rounded-xl" loading="lazy" />
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Instala FarmaGuinea</h1>
          <p className="text-xs text-muted-foreground">Ocupa poco y funciona sin internet.</p>
        </div>
      </div>

      <Pasos titulo="En Android (Chrome)" pasos={PASOS_ANDROID} />
      <Pasos titulo="En iPhone (Safari)" pasos={PASOS_IPHONE} />

      <button
        type="button"
        onClick={compartir}
        className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground"
      >
        <MessageCircle className="h-4 w-4" /> Compartir por WhatsApp
      </button>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
        Consejo para farmacias: imprime un cartel con el enlace farmaguinea.com/instalar y un código QR
        para que tus clientes lo instalen en un minuto.
      </p>
    </div>
  );
}