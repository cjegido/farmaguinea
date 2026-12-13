import { useEffect, useState } from 'react';
import InvitaFarmacia from '@/components/invitaciones/InvitaFarmacia';
import { cargarMisInvitaciones, resumenInvitaciones } from '@/lib/invitaciones';
import { leerZona } from '@/lib/zona';
import { usePageMeta } from '@/lib/seo';

export default function Invitar() {
  const [resumen, setResumen] = useState(null);

  usePageMeta({
    title: 'Invitar a una farmacia | FarmaGuinea',
    description: 'Invita a tu farmacia de confianza a FarmaGuinea por WhatsApp. Es gratis y así podrás encontrar sus medicamentos desde el móvil.',
  });

  useEffect(() => {
    cargarMisInvitaciones()
      .then((lista) => setResumen(resumenInvitaciones(lista)))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-8 pt-4">
      <h1 className="text-xl font-bold tracking-tight text-foreground">Invitar a una farmacia</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Envíale el enlace por WhatsApp a la farmacia donde compras siempre.
      </p>

      <InvitaFarmacia ciudad={leerZona().city} />

      {resumen && resumen.total > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Farmacias que has invitado: <strong className="font-semibold text-foreground">{resumen.total}</strong>{' '}
          ({resumen.dentro} ya están en FarmaGuinea)
        </p>
      )}
    </div>
  );
}