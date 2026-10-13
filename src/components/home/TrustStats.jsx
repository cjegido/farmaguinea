const LABELS = {
  pharmacies: 'Farmacias',
  medicines: 'Medicamentos',
  cities: 'Ciudades',
};

export default function TrustStats({ pharmacies = 0, medicines = 0, cities = 0 }) {
  const values = { pharmacies, medicines, cities };
  return (
    <div className="grid grid-cols-3 gap-2.5 lg:gap-4 mt-5">
      {Object.keys(LABELS).map((key) => (
        <div
          key={key}
          className="rounded-2xl border border-border bg-card/50 px-3 py-3.5 text-center"
        >
          <p className="text-xl lg:text-3xl font-black text-gradient-teal leading-none">
            {Number(values[key] || 0).toLocaleString()}
          </p>
          <p className="text-[10px] lg:text-xs text-muted-foreground mt-1.5">{LABELS[key]}</p>
        </div>
      ))}
    </div>
  );
}