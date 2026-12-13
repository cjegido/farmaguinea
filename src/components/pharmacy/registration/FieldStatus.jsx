import { Check, AlertCircle } from '@/components/icons/IconosPanel';

export default function FieldStatus({ error, valid, hint, validLabel = 'Correcto' }) {
  if (error) {
    return (
      <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1.5">
        <AlertCircle className="h-3 w-3 shrink-0" />
        {error}
      </p>
    );
  }
  if (valid) {
    return (
      <p className="text-xs text-primary mt-1.5 flex items-center gap-1.5">
        <Check className="h-3 w-3 shrink-0" />
        {validLabel}
      </p>
    );
  }
  if (hint) {
    return <p className="text-xs text-muted-foreground mt-1.5">{hint}</p>;
  }
  return null;
}