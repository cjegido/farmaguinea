import { base44 } from '@/api/base44Client';

// Tabla de sintomas (editable desde administracion). Los valores iniciales son los
// que se cargan en la entidad Sintoma; aqui quedan como respaldo sin conexion.
export const SINTOMAS_INICIALES = [
  {
    nombre: 'fiebre',
    sinonimos: ['calentura', 'temperatura', 'fiebre alta'],
    principios: ['paracetamol', 'ibuprofeno'],
    aviso: 'Si la fiebre dura más de 2 días, o es un niño pequeño o una mujer embarazada, acude a un centro de salud.',
    orden: 1,
  },
  {
    nombre: 'dolor de cabeza',
    sinonimos: ['dolor', 'cabeza', 'cefalea', 'migrana', 'migraña'],
    principios: ['paracetamol', 'ibuprofeno'],
    orden: 2,
  },
  {
    nombre: 'fiebre niño',
    sinonimos: ['fiebre bebé', 'fiebre bebe', 'fiebre niños', 'fiebre ninos', 'fiebre infantil'],
    principios: ['paracetamol', 'ibuprofeno'],
    formas: ['jarabe', 'gotas', 'supositorio', 'suspension'],
    orden: 3,
  },
  {
    nombre: 'paludismo',
    sinonimos: ['malaria', 'palu', 'fiebre paludica'],
    principios: ['artemeter', 'lumefantrina', 'artesunato', 'amodiaquina', 'test de malaria', 'test rapido de malaria'],
    aviso: 'Si la fiebre dura más de 2 días, o es un niño pequeño o una mujer embarazada, acude a un centro de salud.',
    orden: 4,
  },
  {
    nombre: 'diarrea',
    sinonimos: ['descomposicion', 'deposiciones liquidas'],
    principios: ['sales de rehidratacion oral', 'rehidratacion oral', 'zinc', 'sro'],
    orden: 5,
  },
  {
    nombre: 'tos',
    sinonimos: ['tos seca', 'tos con flema', 'catarro'],
    principios: ['dextrometorfano', 'ambroxol', 'bromhexina', 'guafenesina', 'clobutinol', 'jarabe para la tos'],
    formas: ['jarabe', 'gotas', 'sobre'],
    orden: 6,
  },
  {
    nombre: 'alergia',
    sinonimos: ['picor', 'picazon', 'ronchas', 'urticaria'],
    principios: ['cetirizina', 'loratadina', 'clorfenamina', 'fexofenadina', 'desloratadina', 'difenhidramina'],
    orden: 7,
  },
  {
    nombre: 'acidez',
    sinonimos: ['ardor de estomago', 'ardor de estómago', 'agruras', 'reflujo'],
    principios: ['omeprazol', 'pantoprazol', 'hidroxido de aluminio', 'carbonato de calcio', 'ranitidina', 'famotidina', 'antiacido'],
    orden: 8,
  },
];

// Lee la tabla guardada; si aun no hay registros usa la inicial.
export async function cargarSintomas() {
  const rows = await base44.entities.Sintoma.list().catch(() => []);
  const activos = (rows || []).filter((s) => s.activo !== false && s.nombre);
  if (!activos.length) return SINTOMAS_INICIALES;
  return activos.sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
}

export function tablaSintomas(rows) {
  return rows && rows.length ? rows : SINTOMAS_INICIALES;
}