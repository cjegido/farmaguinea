// Plantilla curada de medicamentos esenciales mas habituales en Guinea Ecuatorial.
// Se usa como lista de partida: la farmacia marca lo que tiene y pone el precio.

export const ESENCIALES = [
  // Antipaludicos
  { n: 'Coartem', p: 'artemeter + lumefantrina', c: '20/120 mg', f: 'comprimido', cat: 'antipaludico' },
  { n: 'Coartem', p: 'artemeter + lumefantrina', c: '80/480 mg', f: 'comprimido', cat: 'antipaludico' },
  { n: 'Artesunato', p: 'artesunato', c: '60 mg', f: 'inyectable', cat: 'antipaludico' },
  { n: 'Artemeter inyectable', p: 'artemeter', c: '80 mg', f: 'inyectable', cat: 'antipaludico' },
  { n: 'Artesunato + amodiaquina', p: 'artesunato + amodiaquina', c: '100/270 mg', f: 'comprimido', cat: 'antipaludico' },
  { n: 'Fansidar', p: 'sulfadoxina + pirimetamina', c: '500/25 mg', f: 'comprimido', cat: 'antipaludico' },
  { n: 'Quinina', p: 'quinina', c: '300 mg', f: 'comprimido', cat: 'antipaludico' },
  { n: 'Quinina inyectable', p: 'quinina', c: '600 mg/2 ml', f: 'inyectable', cat: 'antipaludico' },
  { n: 'Eurartesim', p: 'dihidroartemisinina + piperaquina', c: '40/320 mg', f: 'comprimido', cat: 'antipaludico' },
  { n: 'Primaquina', p: 'primaquina', c: '15 mg', f: 'comprimido', cat: 'antipaludico' },

  // Antibioticos
  { n: 'Amoxil', p: 'amoxicilina', c: '500 mg', f: 'capsula', cat: 'antibiotico' },
  { n: 'Amoxicilina', p: 'amoxicilina', c: '250 mg/5 ml', f: 'jarabe', cat: 'antibiotico' },
  { n: 'Amoxicilina + acido clavulanico', p: 'amoxicilina + acido clavulanico', c: '500/125 mg', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Augmentin', p: 'amoxicilina + acido clavulanico', c: '1 g', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Azitromicina', p: 'azitromicina', c: '500 mg', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Zitromax', p: 'azitromicina', c: '200 mg/5 ml', f: 'jarabe', cat: 'antibiotico' },
  { n: 'Ciprofloxacino', p: 'ciprofloxacino', c: '500 mg', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Doxiciclina', p: 'doxiciclina', c: '100 mg', f: 'capsula', cat: 'antibiotico' },
  { n: 'Metronidazol', p: 'metronidazol', c: '500 mg', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Metronidazol jarabe', p: 'metronidazol', c: '250 mg/5 ml', f: 'jarabe', cat: 'antibiotico' },
  { n: 'Ceftriaxona', p: 'ceftriaxona', c: '1 g', f: 'inyectable', cat: 'antibiotico' },
  { n: 'Cefixima', p: 'cefixima', c: '400 mg', f: 'capsula', cat: 'antibiotico' },
  { n: 'Eritromicina', p: 'eritromicina', c: '500 mg', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Cotrimoxazol', p: 'sulfametoxazol + trimetoprima', c: '480 mg', f: 'comprimido', cat: 'antibiotico' },
  { n: 'Cloranfenicol', p: 'cloranfenicol', c: '500 mg', f: 'capsula', cat: 'antibiotico' },
  { n: 'Gentamicina', p: 'gentamicina', c: '80 mg', f: 'inyectable', cat: 'antibiotico' },

  // Analgesicos y fiebre
  { n: 'Paracetamol', p: 'paracetamol', c: '500 mg', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Paracetamol', p: 'paracetamol', c: '1 g', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Paracetamol jarabe', p: 'paracetamol', c: '120 mg/5 ml', f: 'jarabe', cat: 'analgesico_fiebre' },
  { n: 'Ibuprofeno', p: 'ibuprofeno', c: '400 mg', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Ibuprofeno jarabe', p: 'ibuprofeno', c: '100 mg/5 ml', f: 'jarabe', cat: 'analgesico_fiebre' },
  { n: 'Diclofenaco', p: 'diclofenaco', c: '50 mg', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Diclofenaco inyectable', p: 'diclofenaco', c: '75 mg/3 ml', f: 'inyectable', cat: 'analgesico_fiebre' },
  { n: 'Aspirina', p: 'acido acetilsalicilico', c: '500 mg', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Aspirina proteccion', p: 'acido acetilsalicilico', c: '100 mg', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Tramadol', p: 'tramadol', c: '50 mg', f: 'capsula', cat: 'analgesico_fiebre' },
  { n: 'Naproxeno', p: 'naproxeno', c: '500 mg', f: 'comprimido', cat: 'analgesico_fiebre' },
  { n: 'Buscapina', p: 'hioscina', c: '10 mg', f: 'comprimido', cat: 'analgesico_fiebre' },

  // Pediatria
  { n: 'Amoxicilina pediatrica', p: 'amoxicilina', c: '125 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Amoxicilina + clavulanico pediatrico', p: 'amoxicilina + acido clavulanico', c: '250/62,5 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Eritromicina pediatrica', p: 'eritromicina', c: '125 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Cotrimoxazol pediatrico', p: 'sulfametoxazol + trimetoprima', c: '240 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Mebendazol pediatrico', p: 'mebendazol', c: '100 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Zinc', p: 'zinc', c: '20 mg', f: 'comprimido', cat: 'pediatria' },
  { n: 'Ibuprofeno pediatrico', p: 'ibuprofeno', c: '100 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Suero oral pediatrico', p: 'sales de rehidratacion oral', c: 'sobre', f: 'sobre', cat: 'pediatria' },
  { n: 'Dexametasona pediatrica', p: 'dexametasona', c: '2 mg/5 ml', f: 'jarabe', cat: 'pediatria' },
  { n: 'Vitamina A pediatrica', p: 'retinol', c: '100.000 UI', f: 'capsula', cat: 'pediatria' },

  // Diabetes
  { n: 'Metformina', p: 'metformina', c: '500 mg', f: 'comprimido', cat: 'diabetes' },
  { n: 'Metformina', p: 'metformina', c: '850 mg', f: 'comprimido', cat: 'diabetes' },
  { n: 'Glibenclamida', p: 'glibenclamida', c: '5 mg', f: 'comprimido', cat: 'diabetes' },
  { n: 'Insulina NPH', p: 'insulina humana isofana', c: '100 UI/ml', f: 'inyectable', cat: 'diabetes' },
  { n: 'Insulina regular', p: 'insulina humana', c: '100 UI/ml', f: 'inyectable', cat: 'diabetes' },
  { n: 'Insulina glargina', p: 'insulina glargina', c: '100 UI/ml', f: 'inyectable', cat: 'diabetes' },

  // Hipertension
  { n: 'Amlodipino', p: 'amlodipino', c: '5 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Amlodipino', p: 'amlodipino', c: '10 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Enalapril', p: 'enalapril', c: '10 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Lisinopril', p: 'lisinopril', c: '10 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Losartan', p: 'losartan', c: '50 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Hidroclorotiazida', p: 'hidroclorotiazida', c: '25 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Atenolol', p: 'atenolol', c: '50 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Nifedipino', p: 'nifedipino', c: '20 mg', f: 'comprimido', cat: 'hipertension' },
  { n: 'Furosemida', p: 'furosemida', c: '40 mg', f: 'comprimido', cat: 'hipertension' },

  // Salud sexual y reproductiva
  { n: 'Anticonceptivo oral combinado', p: 'etinilestradiol + levonorgestrel', c: '0,03/0,15 mg', f: 'comprimido', cat: 'salud_sexual_reproductiva' },
  { n: 'Levonorgestrel', p: 'levonorgestrel', c: '1,5 mg', f: 'comprimido', cat: 'salud_sexual_reproductiva' },
  { n: 'Preservativo masculino', p: 'preservativo', c: 'unidad', f: 'otro', cat: 'salud_sexual_reproductiva' },
  { n: 'Fluconazol', p: 'fluconazol', c: '150 mg', f: 'capsula', cat: 'salud_sexual_reproductiva' },
  { n: 'Metronidazol ovulo', p: 'metronidazol', c: '500 mg', f: 'otro', cat: 'salud_sexual_reproductiva' },
  { n: 'Medroxiprogesterona', p: 'medroxiprogesterona', c: '150 mg', f: 'inyectable', cat: 'salud_sexual_reproductiva' },
  { n: 'Azitromicina', p: 'azitromicina', c: '1 g', f: 'comprimido', cat: 'salud_sexual_reproductiva' },
  { n: 'Test rapido VIH', p: 'prueba de deteccion', c: 'unidad', f: 'otro', cat: 'salud_sexual_reproductiva' },

  // Rehidratacion
  { n: 'Sales de rehidratacion oral', p: 'sales de rehidratacion oral', c: 'sobre', f: 'sobre', cat: 'rehidratacion' },
  { n: 'Suero fisiologico', p: 'cloruro de sodio', c: '0,9% 500 ml', f: 'inyectable', cat: 'rehidratacion' },
  { n: 'Ringer lactato', p: 'ringer lactato', c: '500 ml', f: 'inyectable', cat: 'rehidratacion' },
  { n: 'Glucosa 5%', p: 'glucosa', c: '500 ml', f: 'inyectable', cat: 'rehidratacion' },

  // Vitaminas
  { n: 'Vitamina C', p: 'acido ascorbico', c: '500 mg', f: 'comprimido', cat: 'vitaminas' },
  { n: 'Complejo B', p: 'vitaminas del grupo B', c: 'comprimido', f: 'comprimido', cat: 'vitaminas' },
  { n: 'Acido folico', p: 'acido folico', c: '5 mg', f: 'comprimido', cat: 'vitaminas' },
  { n: 'Hierro + acido folico', p: 'sulfato ferroso + acido folico', c: 'comprimido', f: 'comprimido', cat: 'vitaminas' },
  { n: 'Sulfato ferroso', p: 'sulfato ferroso', c: '200 mg', f: 'comprimido', cat: 'vitaminas' },
  { n: 'Vitamina D', p: 'colecalciferol', c: '1000 UI', f: 'capsula', cat: 'vitaminas' },
  { n: 'Vitamina A', p: 'retinol', c: '200.000 UI', f: 'capsula', cat: 'vitaminas' },
  { n: 'Multivitaminico', p: 'multivitaminas', c: 'comprimido', f: 'comprimido', cat: 'vitaminas' },

  // Otros
  { n: 'Omeprazol', p: 'omeprazol', c: '20 mg', f: 'capsula', cat: 'otros' },
  { n: 'Ranitidina', p: 'ranitidina', c: '150 mg', f: 'comprimido', cat: 'otros' },
  { n: 'Salbutamol inhalador', p: 'salbutamol', c: '100 mcg', f: 'otro', cat: 'otros' },
  { n: 'Salbutamol jarabe', p: 'salbutamol', c: '2 mg/5 ml', f: 'jarabe', cat: 'otros' },
  { n: 'Prednisolona', p: 'prednisolona', c: '5 mg', f: 'comprimido', cat: 'otros' },
  { n: 'Dexametasona inyectable', p: 'dexametasona', c: '4 mg', f: 'inyectable', cat: 'otros' },
  { n: 'Loratadina', p: 'loratadina', c: '10 mg', f: 'comprimido', cat: 'otros' },
  { n: 'Cetirizina', p: 'cetirizina', c: '10 mg', f: 'comprimido', cat: 'otros' },
  { n: 'Clotrimazol crema', p: 'clotrimazol', c: '1%', f: 'crema', cat: 'otros' },
  { n: 'Betametasona crema', p: 'betametasona', c: '0,1%', f: 'crema', cat: 'otros' },
  { n: 'Albendazol', p: 'albendazol', c: '400 mg', f: 'comprimido', cat: 'otros' },
  { n: 'Mebendazol', p: 'mebendazol', c: '100 mg', f: 'comprimido', cat: 'otros' },
  { n: 'Agua oxigenada', p: 'peroxido de hidrogeno', c: '10 vol', f: 'otro', cat: 'otros' },
  { n: 'Alcohol 70', p: 'etanol', c: '70%', f: 'otro', cat: 'otros' },
  { n: 'Povidona yodada', p: 'povidona yodada', c: '10%', f: 'otro', cat: 'otros' },
  { n: 'Suero glucosado pediatrico', p: 'glucosa', c: '5% 250 ml', f: 'inyectable', cat: 'rehidratacion' },
];

// Fila con la forma que usa el emparejamiento con el catalogo maestro.
export const esencialesComoFilas = () =>
  ESENCIALES.map((e, index) => ({
    key: `${e.n}-${e.c}-${index}`,
    nombre: e.n,
    principio_activo: e.p,
    concentracion: e.c,
    forma: e.f,
    categoria: e.cat,
  }));