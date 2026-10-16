const LABELS = {
  pharmacies: 'Farmacias',
  medicines: 'Medicamentos',
  cities: 'Ciudades',
};

export default function TrustStats({ pharmacies = 0, medicines = 0, cities = 0 }) {
  const values = { pharmacies, medicines, cities };
  return (
    <dl className="mt-4 grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-muted/40">
      {Object.keys(LABELS).map((key) => (
        <div key={key} className="px-4 py-3 text-center">
          <dd className="text-xl font-semibold tabular-nums text-foreground">
            {Number(values[key] || 0).toLocaleString('es-ES', { useGrouping: 'always' })}
          </dd>
          <dt className="mt-0.5 text-xs text-muted-foreground">{LABELS[key]}</dt>
        </div>
      ))}
    </dl>
  );
}
