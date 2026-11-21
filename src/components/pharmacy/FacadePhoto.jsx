import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

// Foto de la fachada: el archivo es privado, se firma para mostrarlo.
// Ancho completo, 16:9, carga diferida. Sin foto no se dibuja nada.
export default function FacadePhoto({ uri, name }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!uri) return;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri })
      .then(({ signed_url }) => { if (alive) setUrl(signed_url); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [uri]);

  if (!uri || failed) return null;

  return (
    <div className="mt-4 w-full overflow-hidden border-b border-border bg-muted">
      {url ? (
        <img
          src={url}
          alt={`Fachada de ${name}`}
          loading="lazy"
          decoding="async"
          width={1280}
          height={720}
          className="aspect-video w-full object-cover"
        />
      ) : (
        <div className="aspect-video w-full animate-pulse bg-muted" />
      )}
    </div>
  );
}