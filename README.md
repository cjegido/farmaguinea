# FarmaGuinea — Node.js 22 + MySQL/MariaDB

Reconstrucción de FarmaGuinea como aplicación propia (sin Base44), lista para
alojar en **cPanel / FastComet**. Incluye tus datos reales: **182 medicamentos**,
4 farmacias, servicios, síntomas, dolencias, sinónimos y ciudades.

## Qué hace

- **Inicio**: buscador, ciudades, servicios y dolencias destacadas, estado de farmacias.
- **Medicamentos**: búsqueda por nombre comercial, principio activo o sinónimo;
  disponibilidad por farmacia y prioridad por ciudad; filtro por categoría;
  búsqueda por síntoma (`/medicamentos?sintoma=acidez`).
- **Farmacias**: listado por ciudad, estado **Abierta / Cerrada / De guardia**
  calculado en hora de Guinea Ecuatorial, horario, WhatsApp, teléfono y mapa.
- **Servicios** y **Dolencias**: catálogos con sus fichas.
- **API JSON**: `/api/medicamentos`, `/api/farmacias`, `/api/health`.

## Tecnología

- Node.js 22 (compatible 20–22) · Express · EJS (renderizado en el servidor) · mysql2.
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

- **Stock de demostración**: la migración 005 añade hasta 200 medicamentos
  activos a cada farmacia solo donde aún no exista un registro de stock. Las
  filas se marcan como demo, se excluyen del panel de la farmacia y se muestran
  con una advertencia en la búsqueda y la ficha del medicamento. El catálogo
  activo actual tiene 180 medicamentos, por lo que se cargan hasta 180 por
  farmacia sin inventar productos ni alterar stock real.
- **Ubicación aproximada**: la ciudad elegida manualmente prevalece. Si no se
  elige, la app usa `CF-IPCountry` y `CF-IPCity` cuando Cloudflare los envía;
  la estimación solo se aplica a ciudades del catálogo. En Cloudflare hay que
  habilitar la transformación gestionada **Add visitor location headers**.
  Sin esas cabeceras, se puede elegir la ciudad manualmente.
- Las existencias demo no representan disponibilidad ni precios reales; los
  usuarios deben confirmarlos con la farmacia antes de desplazarse.
- Los textos de salud son orientativos; se mantienen los avisos de la versión original.
```
