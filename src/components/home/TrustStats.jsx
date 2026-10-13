const LABELS = {
  pharmacies: 'Farmacias',
  medicines: 'Medicamentos',
  cities: 'Ciudades',
};

export default function TrustStats({ pharmacies = 0, medicines = 0, cities = 0 }) {
  const values = { pharmacies, medicines, cities };
  return (
    <div className="mt-8 grid grid-cols-3 border-t border-border pt-5">
      {Object.keys(LABELS).map((key, index) => (
        <div key={key} className={index > 0 ? 'border-l border-border pl-4 lg:pl-5' : ''}>
          <p className="font-display text-2xl font-medium tabular-nums tracking-[-0.01em] text-foreground lg:text-3xl">
            {Number(values[key] || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground lg:text-[11px]">
            {LABELS[key]}
          </p>
        </div>
      ))}
    </div>
  );
}