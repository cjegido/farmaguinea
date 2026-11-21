import { useEffect } from 'react';

export const SITE_TITLE = 'FarmaGuinea · Encuentra tus medicamentos';
export const SITE_DESCRIPTION =
  'Encuentra medicamentos en farmacias verificadas de Malabo, Bata y toda Guinea Ecuatorial. Compara precios en XAF y contacta por WhatsApp.';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

// Titulo y descripcion propios de cada pagina (pestaña, Google y vistas previas al compartir).
export function usePageMeta({ title, description } = {}) {
  useEffect(() => {
    const t = title || SITE_TITLE;
    const d = description || SITE_DESCRIPTION;
    document.title = t;
    setMeta('name', 'description', d);
    setMeta('property', 'og:title', t);
    setMeta('property', 'og:description', d);
    setMeta('name', 'twitter:title', t);
    setMeta('name', 'twitter:description', d);
  }, [title, description]);
}