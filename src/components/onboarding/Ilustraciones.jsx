// Ilustraciones del onboarding: SVG ligeros (unos pocos KB), sin fotos ni video.
export function IlustracionFarmacia() {
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full max-w-[320px]" role="img" aria-label="Una persona con el móvil delante de una farmacia">
      <rect width="320" height="200" rx="18" className="fill-emerald-50" />
      <rect y="162" width="320" height="38" rx="0" className="fill-emerald-100" />

      {/* Farmacia */}
      <rect x="182" y="62" width="118" height="100" rx="6" className="fill-white" strokeWidth="2" stroke="currentColor" strokeOpacity="0.25" />
      <rect x="176" y="52" width="130" height="16" rx="4" className="fill-primary" />
      <path d="M186 52h14v16h-14zM214 52h14v16h-14zM242 52h14v16h-14zM270 52h14v16h-14z" className="fill-white" fillOpacity="0.75" />
      <rect x="228" y="80" width="26" height="8" rx="2" className="fill-primary" />
      <rect x="237" y="71" width="8" height="26" rx="2" className="fill-primary" />
      <rect x="196" y="118" width="34" height="44" rx="4" className="fill-emerald-100" />
      <rect x="252" y="118" width="34" height="26" rx="4" className="fill-emerald-100" />

      {/* Persona con el móvil */}
      <circle cx="86" cy="92" r="17" className="fill-amber-200" />
      <path d="M69 92a17 17 0 0 1 34 0c-4-9-10-13-17-13s-13 4-17 13z" className="fill-slate-800" />
      <path d="M72 118c4-8 9-12 14-12s10 4 14 12l6 44H66z" className="fill-primary" />
      <rect x="104" y="120" width="18" height="30" rx="4" className="fill-slate-800" />
      <rect x="107" y="124" width="12" height="22" rx="2" className="fill-white" />
      <circle cx="113" cy="130" r="3" className="fill-emerald-500" />

      {/* Aviso de WhatsApp */}
      <rect x="112" y="56" width="56" height="34" rx="10" className="fill-white" strokeWidth="2" stroke="currentColor" strokeOpacity="0.2" />
      <path d="M124 90l-6 10 16-10z" className="fill-white" />
      <circle cx="128" cy="73" r="4" className="fill-emerald-500" />
      <rect x="136" y="66" width="22" height="4" rx="2" className="fill-emerald-200" />
      <rect x="136" y="75" width="16" height="4" rx="2" className="fill-emerald-200" />
    </svg>
  );
}

export function IlustracionMapa() {
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full max-w-[320px]" role="img" aria-label="Mapa con tu posición y farmacias alrededor">
      <rect width="320" height="200" rx="18" className="fill-emerald-50" />

      {/* Calles */}
      <path d="M-10 140h340" strokeWidth="14" stroke="currentColor" strokeOpacity="0.08" />
      <path d="M96 -10v220" strokeWidth="14" stroke="currentColor" strokeOpacity="0.08" />
      <path d="M-10 60h340" strokeWidth="8" stroke="currentColor" strokeOpacity="0.06" />
      <path d="M228 -10v220" strokeWidth="8" stroke="currentColor" strokeOpacity="0.06" />

      {/* Radio de cercanía */}
      <circle cx="160" cy="100" r="62" fill="none" strokeWidth="2" strokeDasharray="6 6" stroke="currentColor" strokeOpacity="0.25" />

      {/* Farmacias */}
      {[[92, 66], [230, 74], [214, 146], [96, 140]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="12" className="fill-white" strokeWidth="2" stroke="currentColor" strokeOpacity="0.2" />
          <rect x={x - 5} y={y - 1.5} width="10" height="3" rx="1" className="fill-primary" />
          <rect x={x - 1.5} y={y - 5} width="3" height="10" rx="1" className="fill-primary" />
        </g>
      ))}

      {/* Tu posición */}
      <path d="M160 62c-13 0-23 10-23 22 0 16 23 38 23 38s23-22 23-38c0-12-10-22-23-22z" className="fill-primary" />
      <circle cx="160" cy="84" r="8" className="fill-white" />
    </svg>
  );
}