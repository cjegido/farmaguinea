# FarmaGuinea — Node.js 22 + MySQL/MariaDB

Reconstrucción de FarmaGuinea como aplicación propia (sin Base44), lista para
alojar en **cPanel / FastComet**. Incluye tus datos reales: **182 medicamentos**,
3 farmacias, servicios, síntomas, dolencias, sinónimos y ciudades.

## Qué hace

- **Inicio**: buscador con sugerencias para consultar hasta cinco medicamentos,
  con resultados agrupados por farmacia. Incluye farmacias de la ciudad y
  permite confirmar o cambiar la ubicación durante la bienvenida.
- **Medicamentos**: búsqueda por nombre comercial, principio activo o sinónimo;
  todas las farmacias que han publicado el medicamento, disponibilidad sin
  mostrar cantidades, precios orientativos y orden aproximado por cercanía y
  precio; filtro por categoría y búsqueda por síntoma (`/medicamentos?sintoma=acidez`).
- **Farmacias**: listado por ciudad, estado **Abierta / Cerrada / De guardia**
  calculado en hora de Guinea Ecuatorial, ficha pública con su catálogo y precios,
  seguimiento con avisos push, WhatsApp, teléfono y mapa.
- **Servicios** y **Dolencias**: catálogos con sus fichas.
- **Cuentas de farmacia**: solicitud pendiente de revisión manual, correo de
  recepción y aprobación, acceso con email o teléfono asociado, gestión de
  inventario, perfil y estadísticas. El panel admin muestra autorización,
  representante legal, contacto y ubicación de cada farmacia. El acceso de
  inicio de sesión y registro está en el portal «Para farmacias».
- **API JSON**: `/api/medicamentos`, `/api/farmacias`, `/api/health`.

## Tecnología

- Node.js 22 (compatible 20–22) · Express · EJS (renderizado en el servidor) · mysql2 · web-push.
- Sin framework de frontend: HTML server-rendered, rápido y fácil de alojar.

---

## Estructura

```
app.js                 → entrada de la app (archivo de arranque en cPanel)
.env.example           → plantilla de configuración (copiar a .env)
package.json
db/
  schema.sql           → crea las tablas
  seed.sql             → inserta tus datos
scripts/
  setup-db.js          → crea tablas + inserta datos (alternativa a phpMyAdmin)
src/
  db.js                → conexión MySQL/MariaDB
  openingHours.js      → lógica de horarios y guardia (hora de Malabo)
  search.js            → búsqueda de medicamentos y por síntoma
views/                 → plantillas EJS
public/                → CSS, favicon, iconos
```

---

## Despliegue en cPanel / FastComet (paso a paso)

### 1. Crear la base de datos
En cPanel → **MySQL® Databases**:
1. Crea una base de datos, p. ej. `tuusuario_farmaguinea`.
2. Crea un usuario con contraseña.
3. Añade el usuario a la base de datos con **ALL PRIVILEGES**.
Anota los nombres completos (cPanel les pone tu usuario como prefijo).

### 2. Subir los archivos
Sube el contenido de esta carpeta (por File Manager, Git o FTP) a una carpeta
en tu cuenta, por ejemplo `/home/tuusuario/farmaguinea`.
(No hace falta que esté dentro de `public_html`.)

### 3. Crear la app Node.js
En cPanel → **Setup Node.js App** → **Create Application**:
- **Node.js version**: 22 (o 20).
- **Application mode**: Production.
- **Application root**: `farmaguinea` (la carpeta donde subiste los archivos).
- **Application URL**: tu dominio o subdominio.
- **Application startup file**: `app.js`.
Pulsa **Create**.

### 4. Configurar credenciales
Copia `.env.example` a `.env` y rellena `DB_NAME`, `DB_USER`, `DB_PASSWORD`
(con los nombres completos del paso 1). `DB_HOST` suele ser `localhost`.

### 5. Instalar dependencias
En la pantalla de la app, pulsa **Run NPM Install**
(o abre el terminal que indica cPanel y ejecuta `npm install`).

### 6. Cargar los datos
Dos opciones:
- **phpMyAdmin**: importa primero `db/schema.sql` y luego `db/seed.sql`.
- **Script**: en el terminal de la app (el que activa el entorno virtual que
  muestra cPanel), ejecuta:
  ```
  node scripts/setup-db.js
  node scripts/migrate.js
  ```

### 7. Arrancar
Pulsa **Restart** en la app. Abre tu dominio: debería cargar FarmaGuinea.

### Recuperar contraseña
Configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER` y `SMTP_PASS`
en `.env` y ejecuta la migración 015. Las farmacias y administradores pueden
solicitar un enlace desde sus respectivos accesos usando el correo registrado.
El enlace dura 30 minutos, es de un solo uso y cierra las sesiones anteriores.
Si el correo no llega, revisa spam y los registros del servidor; SMTP debe estar
operativo. La recuperación no activa cuentas pendientes ni suspendidas.

### Avisos push de nuevas publicaciones
En el terminal de cPanel, con el entorno Node.js de la aplicación activado,
genera las claves VAPID:
```
npx web-push generate-vapid-keys
```
Copia la clave pública y privada en las variables `VAPID_PUBLIC_KEY` y
`VAPID_PRIVATE_KEY` del `.env` de la aplicación, y configura `VAPID_SUBJECT`
con un correo de contacto en formato `mailto:correo@tudominio.com`. La clave
privada debe mantenerse secreta. Ejecuta `node scripts/migrate.js` y reinicia
la aplicación. Los usuarios podrán seguir farmacias desde un navegador que
admita notificaciones push.
Un administrador también puede enviar una notificación de prueba desde
`/selema`; el aviso llega a todos los seguidores de la farmacia seleccionada
sin crear ni modificar medicamentos.

---

## Desarrollo en local

```
cp .env.example .env     # apunta a tu MySQL/MariaDB local
npm install
npm run db:setup         # crea tablas e inserta datos
npm run db:migrate       # aplica las migraciones
npm start                # http://localhost:3000
```

---

## Notas

- **Lector e inventario**: ejecuta las migraciones hasta la 016 antes de reiniciar;
  las vistas necesitan permiso `CREATE VIEW`. En «Mi stock», una farmacia con sesión
  iniciada puede leer EAN-13 y DataMatrix con cámara (requiere HTTPS y permiso
  del navegador), o introducir el código manualmente. Debe comprobar el envase,
  la fecha y la ficha pública elegida; una asociación de código y ficha es común
  a todas las farmacias y no se puede cambiar desde el panel. Si no existe una
  ficha exacta, debe crear una nueva. Los datos introducidos para un código nuevo no están verificados.
  También puede elegir una presentación existente del catálogo y registrar su
  lote sin código de barras; la selección debe coincidir con el envase. Ambas
  vías permiten guardar cambios sin conexión con el panel ya abierto.
- **Caducidades**: el stock real anterior sin lote confirmado se conserva, pero
  figura como no disponible. Solo cuentan los lotes sincronizados con unidades
  positivas y caducidad igual o posterior al día actual en Guinea Ecuatorial.
  Cuando hay varios lotes, se muestra el menor precio indicado de los vigentes.
  Los ejemplos demo siguen visibles y etiquetados como simulados.
- **Productos no medicamentosos**: en «Mi stock → Productos» elige una categoría,
  marca y presentación. Comprueba el envase y registra su caducidad cuando exista;
  es obligatoria para leche y preservativos. Sin fecha se declara que el envase
  no la indica. Se publican solo los productos sincronizados con unidades y sin
  fecha vencida. Cada registro representa un lote con su propia caducidad y precio.
  Los productos también se pueden guardar sin conexión y buscar públicamente.
- **Consulta sin conexión**: al visitar la aplicación con conexión se guarda una
  copia pública de las farmacias, medicamentos, productos y su disponibilidad.
  La copia se actualiza al volver la conexión y periódicamente mientras la
  aplicación esté abierta; si falla, vuelve a intentarlo. Sin conexión
  se puede buscar y cambiar de ciudad en esa copia. La fecha mostrada indica
  cuándo se descargó: disponibilidad, precios y datos pueden haber cambiado,
  por lo que deben confirmarse con la farmacia. Los datos demo siguen marcados.
  Hay que abrir la aplicación al menos una vez con conexión y permitir el
  almacenamiento del navegador; no se guardan sesiones ni páginas privadas.
- **Inventario sin conexión**: inicia sesión y abre el inventario con conexión. Si esta se
  pierde mientras el panel está abierto, puedes seguir trabajando; al volver,
  los cambios se sincronizan con la misma cuenta y farmacia. No se puede abrir
  de nuevo el inventario sin conexión ni sincronizar con el panel cerrado.
  El inventario y los cambios pendientes se guardan en el navegador sin clave adicional: usa un
  dispositivo de confianza, pues quien acceda a sus datos locales podría leerlos.
  Si ya tenías una copia cifrada anterior, puedes recuperar sus pendientes con su
  clave antigua desde la opción correspondiente, sin bloquear el uso normal.
  Los cambios más antiguos que los del servidor se mantienen para revisión.
- **Fuentes del lector**: CIMA es una fuente española; BDPM se consulta mediante
  un servicio externo no oficial y openFDA no verifica sus registros.
  `is_verified` solo identifica una coincidencia con CIMA, no confirma
  autorización ni condiciones de prescripción en Guinea Ecuatorial. El prefijo
  GS1 no demuestra el país de fabricación; los datos detectados son sugerencias
  que la farmacia debe contrastar con el envase.
- **Registro y perfil**: por ahora solo se registran farmacias. La ciudad debe
  elegirse entre las ciudades disponibles del catálogo, tanto al registrarse
  como al actualizar el perfil. Una ciudad antigua fuera del catálogo debe
  corregirse al guardar el perfil.
- **Stock de demostración**: la migración 005 añade hasta 200 medicamentos
  activos a cada farmacia solo donde aún no exista un registro de stock. Las
  filas se marcan como demo, se excluyen del panel de la farmacia y aparecen
  identificadas como datos demo en la búsqueda y las fichas. El catálogo
  activo actual tiene 180 medicamentos, por lo que se cargan hasta 180 por
  farmacia sin inventar productos ni alterar stock real.
- **Fichas solicitadas**: el despliegue ejecuta una actualización transaccional
  única que retira las diez fichas demo importadas anteriormente y añade o
  reutiliza las cuatro farmacias indicadas para cada ciudad. Actualiza la
  ubicación de todas las fichas coincidentes sin desvincular sus cuentas ni
  sustituir inventario real. Si una ficha demo anterior
  tiene una cuenta, inventario real u otros datos ajenos a la prueba, la
  actualización se detiene sin borrar nada. Las fichas existentes de Amanda y
  Sonia procedentes de la semilla conservan su identificador; se retiran los
  datos originales simulados de contacto, horarios, verificación e inventario.
  Los dos medicamentos de ejemplo muestran precios por tira, están marcados
  como simulados y no acreditan disponibilidad ni precios reales. Los nombres
  y ubicaciones fueron facilitados por el usuario, sin verificación adicional.
- **Horarios de prueba**: el despliegue asigna una vez un horario simulado
  diario de 08:00–12:00 y 16:00–20:00. Las guardias simuladas de 24 horas
  corresponden a Los Ángeles y La Roca en Malabo, y La Paz y Tania en Bata.
  Los horarios reales guardados no se sobrescriben: la farmacia puede
  publicarlos desde su perfil marcando la confirmación correspondiente.
  La ubicación de Europa y Tania en Bata se indica como Mbogo Sogo.
- **Ubicación aproximada**: la ciudad elegida manualmente prevalece. Si no se
  elige, la app usa `CF-IPCountry` y `CF-IPCity` cuando Cloudflare los envía;
  la estimación solo se aplica a ciudades del catálogo. En Cloudflare hay que
  habilitar la transformación gestionada **Add visitor location headers**.
  Sin esas cabeceras, se puede elegir la ciudad manualmente o pedir al navegador
  la ubicación del dispositivo para sugerir la ciudad disponible más cercana.
  Las coordenadas del dispositivo se procesan en el navegador; solo se guarda
  la ciudad elegida en una cookie durante un año para recordarla entre sesiones.
- **Uso sin conexión**: el service worker conserva recursos estáticos, pero
  carga las páginas desde la red para respetar la ciudad y la sesión de cada usuario.
  Si no hay conexión, muestra una página genérica de reintento.
- Las existencias demo no representan disponibilidad ni precios reales; los
  usuarios deben confirmarlos con la farmacia antes de desplazarse.
- Las cantidades exactas del inventario son privadas. La web pública indica
  únicamente disponibilidad, precio y si el dato es de demostración.
- La cercanía se estima desde el centro de la ciudad seleccionada o estimada
  por IP; la distancia exacta depende de que la farmacia tenga coordenadas.
- Los textos de salud son orientativos; se mantienen los avisos de la versión original.
```
