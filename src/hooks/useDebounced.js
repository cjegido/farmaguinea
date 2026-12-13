import { useEffect, useState } from 'react';

// Valor con retardo: evita buscar en cada pulsacion (ahorro de datos).
export default function useDebounced(valor, ms = 300) {
  const [diferido, setDiferido] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setDiferido(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return diferido;
}