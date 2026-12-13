import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';

// Foto de la fachada: el archivo es privado, se firma para mostrarlo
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
    <div className="mt-6 overflow-hidden rounded-xl border border-border bg-muted">
      {url ? (
        <img src={url} alt={`Fachada de ${name}`} loading="lazy" decoding="async" className="h-44 w-full object-cover lg:h-56" />
      ) : (
        <div className="h-44 w-full animate-pulse bg-muted lg:h-56" />
      )}
    </div>
  );
}