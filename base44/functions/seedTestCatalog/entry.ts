import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Carga de datos de prueba (solo administradores):
// 1) Catalogo: los 100 medicamentos del "Formulario Farmaceutico" de Guinea Ecuatorial
//    (sin precio: el precio lo fija cada farmacia). No duplica los que ya existan.
// 2) "Farmacia Annobón" con stock inicial de los 50 primeros, usando los precios del
//    formulario como precios iniciales (la farmacia los ajusta desde su panel).
// Se puede ejecutar varias veces: no crea duplicados.

const PHARMACY_NAME = 'Farmacia Annobón';
const STOCK_COUNT = 50;

// Categoria (enum de Medicine)
const C = {
  ML: 'antimalarico', AB: 'antibiotico', AN: 'analgesico', AH: 'antihistaminico', CV: 'cardiovascular',
  DG: 'digestivo', RS: 'respiratorio', DM: 'dermatologico', AP: 'antiparasitario', OT: 'otros',
};
// Forma farmaceutica (enum de Medicine)
const F = { CO: 'comprimidos', CA: 'capsulas', JA: 'jarabe', CR: 'crema', IN: 'inyectable', OT: 'otros' };

// [n, principio activo, marca, grupo, forma (texto), concentracion, receta, caducidad, presentacion, precio, existencia, pais, categoria, forma]
// existencia: S = en stock, A = agotado, C = comprado (pedido en camino)
const ROWS: [number, string, string, string, string, string, boolean, number, string, number, string, string, string, string][] = [
  [1, 'Arteméter + Lumefantrina', 'Coartem', 'Antimalárico', 'Comprimido', '20 mg / 120 mg', false, 2027, '24 comp.', 3500, 'S', 'Suiza', 'ML', 'CO'],
  [2, 'Artesunato + Amodiaquina', 'Winthrop', 'Antimalárico', 'Comprimido', '100 mg / 270 mg', false, 2026, '6 comp.', 2500, 'S', 'Francia', 'ML', 'CO'],
  [3, 'Quinina', 'Quinimax', 'Antimalárico', 'Ampolla inyectable', '300 mg / 2 ml', true, 2027, '5 ampollas', 4000, 'S', 'Francia', 'ML', 'IN'],
  [4, 'Sulfadoxina + Pirimetamina', 'Fansidar', 'Antimalárico (IPTp)', 'Comprimido', '500 mg / 25 mg', false, 2027, '3 comp.', 1500, 'S', 'Suiza', 'ML', 'CO'],
  [5, 'Artesunato', 'Artesunat', 'Antimalárico grave', 'Polvo inyectable (liofilizado)', '60 mg', true, 2026, '1 vial', 5000, 'C', 'China', 'ML', 'IN'],
  [6, 'Paracetamol', 'Gelocatil', 'Analgésico / antipirético', 'Comprimido', '500 mg', false, 2027, '20 comp.', 2000, 'S', 'España', 'AN', 'CO'],
  [7, 'Paracetamol', 'Efferalgan', 'Analgésico / antipirético', 'Comprimido efervescente', '1 g', false, 2027, '8 comp.', 2500, 'S', 'Francia', 'AN', 'CO'],
  [8, 'Paracetamol', 'Doliprane', 'Analgésico pediátrico', 'Jarabe oral', '2,4 %', false, 2026, '100 ml', 2000, 'S', 'Francia', 'AN', 'JA'],
  [9, 'Ibuprofeno', 'Espidifen', 'Antiinflamatorio', 'Granulado oral (sobres)', '600 mg', false, 2027, '20 sobres', 4500, 'S', 'España', 'AN', 'OT'],
  [10, 'Ibuprofeno', 'Dalsy', 'Antiinflamatorio pediátrico', 'Jarabe / suspensión', '20 mg/ml', false, 2026, '150 ml', 3500, 'S', 'España', 'AN', 'JA'],
  [11, 'Amoxicilina', 'Clamoxyl', 'Antibiótico (penicilina)', 'Cápsula', '500 mg', true, 2027, '24 cáps.', 3000, 'S', 'Francia', 'AB', 'CA'],
  [12, 'Amoxicilina + Ácido clavulánico', 'Augmentine', 'Antibiótico de amplio espectro', 'Comprimido', '875 mg / 125 mg', true, 2027, '20 comp.', 6500, 'S', 'España', 'AB', 'CO'],
  [13, 'Amoxicilina + Ácido clavulánico', 'Augmentine Pediátrico', 'Antibiótico pediátrico', 'Polvo para suspensión', '100 mg / 12,5 mg/ml', true, 2026, '120 ml', 5000, 'S', 'España', 'AB', 'JA'],
  [14, 'Ciprofloxacino', 'Ciproflox', 'Antibiótico (quinolona)', 'Comprimido', '500 mg', true, 2027, '10 comp.', 2500, 'S', 'India', 'AB', 'CO'],
  [15, 'Azitromicina', 'Zithromax', 'Antibiótico (macrólido)', 'Comprimido', '500 mg', true, 2027, '3 comp.', 4500, 'S', 'EE. UU.', 'AB', 'CO'],
  [16, 'Ceftriaxona', 'Rocephin', 'Antibiótico (cefalosporina)', 'Polvo inyectable', '1 g', true, 2027, '1 vial', 4000, 'S', 'Suiza', 'AB', 'IN'],
  [17, 'Metronidazol', 'Flagyl', 'Antiamebiano / antibiótico', 'Comprimido', '500 mg', true, 2027, '20 comp.', 2500, 'S', 'Francia', 'AB', 'CO'],
  [18, 'Metronidazol', 'Flagyl Suspensión', 'Antiamebiano pediátrico', 'Suspensión oral', '125 mg / 5 ml', true, 2026, '120 ml', 2000, 'S', 'Francia', 'AB', 'JA'],
  [19, 'Doxiciclina', 'Vibramicina', 'Tetraciclina / antimalárico', 'Cápsula', '100 mg', true, 2027, '10 cáps.', 2000, 'S', 'Alemania', 'AB', 'CA'],
  [20, 'Albendazol', 'Zentel', 'Antiparasitario', 'Comprimido masticable', '400 mg', false, 2027, '1 comp.', 1000, 'S', 'Reino Unido', 'AP', 'CO'],
  [21, 'Mebendazol', 'Vermox', 'Antiparasitario', 'Comprimido', '100 mg', false, 2027, '6 comp.', 1200, 'S', 'Bélgica', 'AP', 'CO'],
  [22, 'Mebendazol', 'Vermox Suspensión', 'Antiparasitario pediátrico', 'Suspensión oral', '100 mg / 5 ml', false, 2026, '30 ml', 1500, 'S', 'Bélgica', 'AP', 'JA'],
  [23, 'Omeprazol', 'Mopral', 'Protector gástrico', 'Cápsula gastrorresistente', '20 mg', false, 2027, '28 cáps.', 3500, 'S', 'Francia', 'DG', 'CA'],
  [24, 'Ranitidina', 'Zantac', 'Antiácido H2', 'Comprimido', '150 mg', false, 2026, '20 comp.', 2000, 'A', 'Reino Unido', 'DG', 'CO'],
  [25, 'Salbutamol', 'Ventolin', 'Broncodilatador', 'Inhalador dosificador', '100 mcg/dosis', true, 2027, '200 dosis', 4500, 'S', 'Reino Unido', 'RS', 'OT'],
  [26, 'Prednisolona', 'Solupred', 'Corticoide sistémico', 'Comprimido efervescente', '20 mg', true, 2027, '20 comp.', 4000, 'S', 'Francia', 'OT', 'CO'],
  [27, 'Dexametasona', 'Dexamethasone', 'Corticoide inyectable', 'Ampolla inyectable', '4 mg / 1 ml', true, 2026, '5 ampollas', 2500, 'S', 'India', 'OT', 'IN'],
  [28, 'Prometazina', 'Phenergan', 'Antihistamínico', 'Comprimido', '25 mg', false, 2027, '20 comp.', 1800, 'S', 'Francia', 'AH', 'CO'],
  [29, 'Cetirizina', 'Zyrtec', 'Antialérgico de 2.ª generación', 'Comprimido', '10 mg', false, 2027, '10 comp.', 2500, 'S', 'Bélgica', 'AH', 'CO'],
  [30, 'Loperamida', 'Imodium', 'Antidiarreico', 'Cápsula', '2 mg', false, 2027, '12 cáps.', 2000, 'S', 'Bélgica', 'DG', 'CA'],
  [31, 'Sales de rehidratación oral', 'SRO Bote OMS', 'Rehidratante oral', 'Polvo en sobres', 'Fórmula OMS 20,5 g', false, 2028, '10 sobres', 1500, 'S', 'India', 'DG', 'OT'],
  [32, 'Hioscina (escopolamina)', 'Buscapina', 'Antiespasmódico', 'Comprimido', '10 mg', false, 2027, '20 comp.', 2500, 'S', 'Alemania', 'DG', 'CO'],
  [33, 'Paracetamol + Hioscina', 'Buscapina Compositum', 'Antiespasmódico / analgésico', 'Comprimido', '500 mg / 10 mg', false, 2027, '20 comp.', 3500, 'S', 'Alemania', 'AN', 'CO'],
  [34, 'Metoclopramida', 'Primperan', 'Procinético / antiemético', 'Comprimido', '10 mg', true, 2027, '30 comp.', 2000, 'S', 'Francia', 'DG', 'CO'],
  [35, 'Ácido fólico', 'Foldine', 'Vitamina B9 / prenatal', 'Comprimido', '5 mg', false, 2027, '30 comp.', 1200, 'S', 'Francia', 'OT', 'CO'],
  [36, 'Sulfato ferroso + Ácido fólico', 'Tardyferon B9', 'Antianémico (embarazo)', 'Comprimido de liberación prolongada', '80 mg / 0,35 mg', false, 2027, '30 comp.', 3000, 'S', 'Francia', 'OT', 'CO'],
  [37, 'Vitamina B (complejo)', 'B-Complex Syrup', 'Multivitamínico', 'Jarabe oral', 'Multidosis 100 ml', false, 2026, '100 ml', 2000, 'S', 'India', 'OT', 'JA'],
  [38, 'Ácido ascórbico', 'Vitamina C Efervescente', 'Vitamina C', 'Comprimido efervescente', '1000 mg', false, 2027, '20 comp.', 1500, 'S', 'Francia', 'OT', 'CO'],
  [39, 'Amlodipino', 'Astudal', 'Antihipertensivo (antagonista del calcio)', 'Comprimido', '10 mg', true, 2027, '30 comp.', 4500, 'S', 'España', 'CV', 'CO'],
  [40, 'Captopril', 'Capoten', 'Antihipertensivo (IECA)', 'Comprimido', '25 mg', true, 2027, '30 comp.', 3000, 'S', 'Reino Unido', 'CV', 'CO'],
  [41, 'Enalapril', 'Renitec', 'Antihipertensivo (IECA)', 'Comprimido', '20 mg', true, 2027, '28 comp.', 3500, 'S', 'EE. UU.', 'CV', 'CO'],
  [42, 'Atenolol', 'Tenormin', 'Betabloqueante', 'Comprimido', '50 mg', true, 2027, '28 comp.', 3000, 'S', 'Reino Unido', 'CV', 'CO'],
  [43, 'Furosemida', 'Lasix', 'Diurético de asa', 'Comprimido', '40 mg', true, 2027, '20 comp.', 2000, 'S', 'Alemania', 'CV', 'CO'],
  [44, 'Glibenclamida', 'Daonil', 'Antidiabético oral', 'Comprimido', '5 mg', true, 2027, '30 comp.', 2500, 'S', 'Francia', 'OT', 'CO'],
  [45, 'Metformina', 'Glucophage', 'Antidiabético (biguanida)', 'Comprimido', '850 mg', true, 2027, '30 comp.', 3500, 'S', 'Francia', 'OT', 'CO'],
  [46, 'Clotrimazol', 'Canesten Óvulo', 'Antifúngico ginecológico', 'Óvulo vaginal', '500 mg', false, 2027, '1 óvulo', 3000, 'S', 'Alemania', 'OT', 'OT'],
  [47, 'Clotrimazol', 'Canesten Crema', 'Antifúngico tópico', 'Crema tópica', '1 % (20 g)', false, 2027, '20 g', 2500, 'S', 'Alemania', 'DM', 'CR'],
  [48, 'Miconazol', 'Daktarin', 'Antifúngico oral / tópico', 'Gel oral / crema', '2 % (40 g)', false, 2027, '40 g', 3000, 'S', 'Bélgica', 'DM', 'CR'],
  [49, 'Fluconazol', 'Triflucan', 'Antifúngico sistémico', 'Cápsula', '150 mg', true, 2027, '1 cáps.', 2500, 'S', 'Francia', 'OT', 'CA'],
  [50, 'Ketoconazol', 'Nizoral', 'Antifúngico (dermatofitosis)', 'Champú dermatológico', '2 % (100 ml)', false, 2026, '100 ml', 4000, 'S', 'Bélgica', 'DM', 'OT'],
  [51, 'Diclofenaco', 'Voltaren Emulgel', 'Antiinflamatorio tópico', 'Gel tópico', '1 % (50 g)', false, 2027, '50 g', 3500, 'S', 'Suiza', 'AN', 'CR'],
  [52, 'Diclofenaco', 'Voltaren Ampollas', 'Analgésico inyectable', 'Ampolla inyectable', '75 mg / 3 ml', true, 2027, '5 ampollas', 3000, 'S', 'Suiza', 'AN', 'IN'],
  [53, 'Tramadol', 'Contramal', 'Analgésico opioide', 'Cápsula', '50 mg', true, 2027, '20 cáps.', 3000, 'S', 'Alemania', 'AN', 'CA'],
  [54, 'Tramadol + Paracetamol', 'Zaldiar', 'Analgésico combinado', 'Comprimido', '37,5 mg / 325 mg', true, 2027, '20 comp.', 4500, 'S', 'Alemania', 'AN', 'CO'],
  [55, 'Neomicina + Bacitracina', 'Bepanthen Antibiótico', 'Cicatrizante / antibiótico', 'Pomada tópica', '500 UI / 5 mg', false, 2027, '30 g', 2500, 'S', 'Suiza', 'DM', 'CR'],
  [56, 'Sulfadiazina de plata', 'Flammazine', 'Quemaduras / cicatrizante', 'Crema tópica', '1 % (50 g)', false, 2026, '50 g', 3500, 'S', 'Holanda', 'DM', 'CR'],
  [57, 'Povidona yodada', 'Betadine Solución', 'Antiséptico cutáneo', 'Solución tópica', '10 % (125 ml)', false, 2028, '125 ml', 2500, 'S', 'Francia', 'DM', 'OT'],
  [58, 'Clorhexidina', 'Cytéal Solución', 'Antiséptico ginecológico', 'Solución espumosa', 'Multidosis 250 ml', false, 2027, '250 ml', 4000, 'S', 'Francia', 'DM', 'OT'],
  [59, 'Oxitocina', 'Syntocinon', 'Uterotónico obstétrico', 'Ampolla inyectable', '10 UI / 1 ml', true, 2026, '5 ampollas', 3500, 'S', 'Suiza', 'OT', 'IN'],
  [60, 'Misoprostol', 'Cytotec', 'Uterotónico / protector', 'Comprimido', '200 mcg', true, 2027, '4 comp.', 6000, 'C', 'EE. UU.', 'OT', 'CO'],
  [61, 'Levonorgestrel', 'Norlevo', 'Anticonceptivo de emergencia', 'Comprimido', '1,5 mg', false, 2028, '1 comp.', 3000, 'S', 'Francia', 'OT', 'CO'],
  [62, 'Levonorgestrel + Etinilestradiol', 'Microgynon', 'Anticonceptivo oral', 'Comprimido recubierto', '0,15 mg / 0,03 mg', false, 2027, '21 comp.', 2000, 'S', 'Alemania', 'OT', 'CO'],
  [63, 'Medroxiprogesterona', 'Depo-Provera', 'Anticonceptivo depot', 'Suspensión inyectable', '150 mg/ml', true, 2027, '1 vial', 2500, 'S', 'EE. UU.', 'OT', 'IN'],
  [64, 'Nistatina', 'Mycostatin', 'Antifúngico de mucosas', 'Suspensión oral', '100.000 UI/ml', true, 2026, '24 ml', 2200, 'S', 'EE. UU.', 'OT', 'JA'],
  [65, 'Carbocisteína', 'Rhinathiol 5%', 'Mucolítico bronquial', 'Jarabe adulto', '5 % (200 ml)', false, 2027, '200 ml', 3000, 'S', 'Francia', 'RS', 'JA'],
  [66, 'Ambroxol', 'Mucinac Jarabe', 'Mucolítico pediátrico', 'Jarabe pediátrico', '15 mg / 5 ml', false, 2026, '100 ml', 2000, 'S', 'India', 'RS', 'JA'],
  [67, 'Dextrometorfano', 'Tussidrill', 'Antitusígeno (tos seca)', 'Jarabe oral', '15 mg / 5 ml', false, 2027, '150 ml', 2500, 'S', 'Francia', 'RS', 'JA'],
  [68, 'Clorfenamina', 'Piriton', 'Antihistamínico de 1.ª generación', 'Comprimido', '4 mg', false, 2027, '30 comp.', 1000, 'S', 'Reino Unido', 'AH', 'CO'],
  [69, 'Diazepam', 'Valium', 'Ansiolítico (controlado)', 'Comprimido', '5 mg', true, 2027, '30 comp.', 3000, 'S', 'Suiza', 'OT', 'CO'],
  [70, 'Fenobarbital', 'Gardenal', 'Antiepiléptico', 'Comprimido', '100 mg', true, 2027, '30 comp.', 2500, 'S', 'Francia', 'OT', 'CO'],
  [71, 'Haloperidol', 'Haldol Solución', 'Antipsicótico', 'Gotas orales', '2 mg/ml', true, 2027, '30 ml', 3500, 'S', 'Bélgica', 'OT', 'JA'],
  [72, 'Bismuto + Tetraciclina + Metronidazol', 'Pylera', 'Erradicación de H. pylori', 'Cápsulas (kit)', 'Tratamiento completo', true, 2026, '1 kit', 18000, 'C', 'Francia', 'DG', 'CA'],
  [73, 'Ceftriaxona + Sulbactam', 'Ceftriax-S', 'Antibiótico potenciado', 'Polvo inyectable', '1000 mg / 500 mg', true, 2027, '1 vial', 4500, 'S', 'India', 'AB', 'IN'],
  [74, 'Cefixima', 'Oroken', 'Cefalosporina de 3.ª generación', 'Comprimido', '200 mg', true, 2027, '10 comp.', 6000, 'S', 'Francia', 'AB', 'CO'],
  [75, 'Gentamicina', 'Gentalline', 'Aminoglucósido inyectable', 'Ampolla inyectable', '80 mg / 2 ml', true, 2026, '5 ampollas', 2000, 'S', 'Francia', 'AB', 'IN'],
  [76, 'Cloranfenicol', 'Chloramphenicol', 'Antibiótico oftálmico', 'Colirio', '0,5 % (10 ml)', true, 2026, '10 ml', 1500, 'S', 'India', 'AB', 'OT'],
  [77, 'Tobramicina + Dexametasona', 'Tobradex', 'Oftálmico combinado', 'Colirio', 'Frasco 5 ml', true, 2027, '5 ml', 4500, 'S', 'EE. UU.', 'AB', 'OT'],
  [78, 'Ácido fusídico', 'Fucidine', 'Antibiótico dérmico', 'Crema tópica', '2 % (15 g)', true, 2027, '15 g', 3000, 'S', 'Dinamarca', 'DM', 'CR'],
  [79, 'Hidrocortisona', 'Dermocortisol', 'Corticoide suave', 'Crema tópica', '1 % (15 g)', false, 2027, '15 g', 2000, 'S', 'Francia', 'DM', 'CR'],
  [80, 'Betametasona', 'Diprosone', 'Corticoide potente', 'Crema tópica', '0,05 % (30 g)', true, 2027, '30 g', 3000, 'S', 'EE. UU.', 'DM', 'CR'],
  [81, 'Permetrina', 'Scabianil 5%', 'Escabicida (sarna)', 'Loción cutánea', '5 % (100 ml)', false, 2027, '100 ml', 4000, 'S', 'Italia', 'DM', 'CR'],
  [82, 'Benzoato de bencilo', 'Ascabiol', 'Escabicida / pediculicida', 'Emulsión cutánea', '10 % (150 ml)', false, 2026, '150 ml', 2500, 'S', 'Francia', 'DM', 'CR'],
  [83, 'Tramadol', 'Contramal Ampollas', 'Analgésico potente IV', 'Ampolla inyectable', '100 mg / 2 ml', true, 2027, '5 ampollas', 3500, 'S', 'Alemania', 'AN', 'IN'],
  [84, 'Ketoprofeno', 'Profenid', 'Antiinflamatorio (AINE)', 'Comprimido', '100 mg', true, 2027, '20 comp.', 3500, 'S', 'Francia', 'AN', 'CO'],
  [85, 'Meloxicam', 'Mobic', 'Antiinflamatorio articular', 'Comprimido', '15 mg', true, 2027, '10 comp.', 4000, 'S', 'Alemania', 'AN', 'CO'],
  [86, 'Alopurinol', 'Zyloric', 'Antiuricémico (gota)', 'Comprimido', '100 mg', true, 2027, '28 comp.', 3000, 'S', 'Reino Unido', 'OT', 'CO'],
  [87, 'Omeprazol', 'Mopral IV', 'Protector gástrico IV', 'Polvo para inyección', '40 mg', true, 2027, '1 vial', 4000, 'S', 'Francia', 'DG', 'IN'],
  [88, 'Lactulosa', 'Duphalac', 'Laxante osmótico', 'Jarabe oral', '66,7 % (200 ml)', false, 2028, '200 ml', 3500, 'S', 'Holanda', 'DG', 'JA'],
  [89, 'Carbón activado', 'Carbophos', 'Antiflatulento / absorbente', 'Comprimido masticable', '400 mg', false, 2028, '20 comp.', 2000, 'S', 'Francia', 'DG', 'CO'],
  [90, 'Diosmectita', 'Smecta', 'Protector intestinal', 'Polvo en sobres', '3 g', false, 2028, '10 sobres', 2500, 'S', 'Francia', 'DG', 'OT'],
  [91, 'Atorvastatina', 'Tahor', 'Hipolipemiante (estatina)', 'Comprimido', '20 mg', true, 2027, '28 comp.', 6000, 'S', 'Francia', 'CV', 'CO'],
  [92, 'Simvastatina', 'Zocor', 'Hipolipemiante (estatina)', 'Comprimido', '20 mg', true, 2027, '28 comp.', 4500, 'S', 'EE. UU.', 'CV', 'CO'],
  [93, 'Ácido acetilsalicílico', 'Kardegic', 'Antiagregante plaquetario', 'Polvo en sobres', '75 mg', true, 2027, '30 sobres', 2500, 'S', 'Francia', 'CV', 'OT'],
  [94, 'Clopidogrel', 'Plavix', 'Antiagregante plaquetario', 'Comprimido', '75 mg', true, 2027, '28 comp.', 8000, 'S', 'Francia', 'CV', 'CO'],
  [95, 'Insulina humana NPH', 'Umuline NPH', 'Insulina intermedia', 'Vial inyectable', '100 UI/ml (10 ml)', true, 2026, '1 vial', 7500, 'S', 'EE. UU.', 'OT', 'IN'],
  [96, 'Insulina rápida soluble', 'Actrapid', 'Insulina rápida', 'Vial inyectable', '100 UI/ml (10 ml)', true, 2026, '1 vial', 7500, 'S', 'Dinamarca', 'OT', 'IN'],
  [97, 'Levotiroxina', 'Euthyrox', 'Hormona tiroidea', 'Comprimido', '50 mcg', true, 2027, '50 comp.', 3000, 'S', 'Alemania', 'OT', 'CO'],
  [98, 'Carbonato cálcico + Vitamina D3', 'Calcichew D3', 'Suplemento óseo', 'Comprimido masticable', '500 mg / 400 UI', false, 2028, '30 comp.', 3500, 'S', 'Noruega', 'OT', 'CO'],
  [99, 'Clotrimazol + Dexametasona + Neomicina', 'Pandora Triple', 'Crema de triple acción', 'Crema tópica', 'Tubo 15 g', false, 2027, '15 g', 2000, 'S', 'India', 'DM', 'CR'],
  [100, 'Agua para inyección', 'Agua P.I. Ampolla', 'Solvente / diluyente', 'Ampolla plástica', '10 ml', false, 2029, '10 ml', 500, 'S', 'España', 'OT', 'IN'],
];

const norm = (v: string) => (v || '').toString().trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const key = (name: string, conc: string) => `${norm(name)}|${norm(conc)}`;

// Unidades de prueba deterministas (mismo resultado en cada ejecucion)
const testQuantity = (n: number) => 6 + ((n * 37) % 55);

function toMedicine(r: typeof ROWS[number]) {
  const [, active, brand, group, formText, conc, rx, , presentation, , , country, cat, form] = r;
  return {
    name: brand,
    generic_name: active,
    active_ingredient: active.replace(/\s*\+\s*/g, ', '),
    concentration: conc,
    forma_farmaceutica: F[form as keyof typeof F],
    category: C[cat as keyof typeof C],
    requires_prescription: rx,
    pais_fabricacion: country,
    description: `Grupo: ${group}. Forma: ${formText}. Presentación habitual: ${presentation.replace(/\.$/, '')}. Fuente: Formulario Farmacéutico de Guinea Ecuatorial.`,
    barcode: '',
  };
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Solo administradores' }, { status: 403 });

    const db = base44.asServiceRole.entities;

    // 1) Catalogo sin duplicados (por nombre + concentracion)
    const existing = await db.Medicine.list();
    const byKey = new Map<string, any>();
    existing.forEach((m: any) => byKey.set(key(m.name, m.concentration), m));

    const medicineIds = new Map<number, string>();
    let createdMedicines = 0;
    for (const r of ROWS) {
      const med = toMedicine(r);
      let found = byKey.get(key(med.name, med.concentration));
      if (!found) {
        found = await db.Medicine.create({ ...med, es_prueba: true });
        byKey.set(key(med.name, med.concentration), found);
        createdMedicines += 1;
      }
      medicineIds.set(r[0], found.id);
    }

    // 2) Farmacia de prueba
    const pharmacies = await db.Pharmacy.filter({ name: PHARMACY_NAME });
    let pharmacy = pharmacies[0];
    const createdPharmacy = !pharmacy;
    if (!pharmacy) {
      pharmacy = await db.Pharmacy.create({
        name: PHARMACY_NAME,
        address: 'Calle Principal',
        street: 'Centro',
        city: 'San Antonio de Palé',
        reference_point: 'Junto a la iglesia, frente a la plaza',
        phone: '222000000',
        description: 'Farmacia de San Antonio de Palé, en la isla de Annobón.',
        latitude: -1.4069,
        longitude: 5.6326,
        verified: false,
        es_prueba: true,
        is_24h: false,
        weekly_schedule: {
          mon: [{ open: '08:00', close: '13:00' }, { open: '16:00', close: '20:00' }],
          tue: [{ open: '08:00', close: '13:00' }, { open: '16:00', close: '20:00' }],
          wed: [{ open: '08:00', close: '13:00' }, { open: '16:00', close: '20:00' }],
          thu: [{ open: '08:00', close: '13:00' }, { open: '16:00', close: '20:00' }],
          fri: [{ open: '08:00', close: '13:00' }, { open: '16:00', close: '20:00' }],
          sat: [{ open: '09:00', close: '14:00' }],
          sun: [],
        },
        opening_hours: 'L-V 08:00–13:00, 16:00–20:00 · S 09:00–14:00',
      });
    }

    // 3) Stock de prueba de los 50 primeros (precio del formulario como precio de prueba)
    const currentStock = await db.StockItem.filter({ pharmacy_id: pharmacy.id });
    const stocked = new Set(currentStock.map((s: any) => s.medicine_id));
    const now = new Date().toISOString();
    let createdStock = 0;
    for (const r of ROWS.slice(0, STOCK_COUNT)) {
      const [n, , , , , , , year, , price, status] = r;
      const medicineId = medicineIds.get(n)!;
      if (stocked.has(medicineId)) continue;
      await db.StockItem.create({
        pharmacy_id: pharmacy.id,
        medicine_id: medicineId,
        price,
        quantity: status === 'A' ? 0 : testQuantity(n),
        expiry_date: `${year}-12-31`,
        codigo_lote: `TEST-${String(n).padStart(3, '0')}`,
        last_updated_by_pharmacy: now,
        es_prueba: true,
      });
      createdStock += 1;
    }

    return Response.json({
      success: true,
      pharmacy_id: pharmacy.id,
      created_pharmacy: createdPharmacy,
      medicines_in_catalog: ROWS.length,
      created_medicines: createdMedicines,
      created_stock_items: createdStock,
    });
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Error interno' }, { status: 500 });
  }
}