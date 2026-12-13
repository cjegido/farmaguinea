// Medicion anonima del onboarding: cuantos pasan por cada paso, cuantos saltan,
// cuantos aceptan el GPS y cuantos no eligen ubicacion. Sin datos personales.
import { base44 } from '@/api/base44Client';

const KEY = 'farmaguinea_onb_medido';

export function registrarOnboarding(tipo, extra = {}) {
  if (!tipo) return;
  const clave = tipo === 'paso' ? `paso_${extra.paso || 0}` : tipo;
  try {
    const enviados = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (enviados[clave]) return;
    enviados[clave] = 1;
    localStorage.setItem(KEY, JSON.stringify(enviados));
  } catch {
    return;
  }
  base44.entities.OnboardingEvento.create({
    tipo,
    paso: extra.paso || 0,
    ciudad: extra.ciudad || '',
  }).catch(() => { /* si falla no molestamos al visitante */ });
}