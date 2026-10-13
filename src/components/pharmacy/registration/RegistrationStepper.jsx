export default function RegistrationStepper({ steps, current }) {
  const progress = ((current + 1) / steps.length) * 100;
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-300">
          Paso {current + 1} de {steps.length}
        </p>
        <p className="text-xs font-medium text-muted-foreground">{steps[current]}</p>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}