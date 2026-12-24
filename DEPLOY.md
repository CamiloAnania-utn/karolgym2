# Despliegue del MVP de KAROLGYM

Este MVP es una app **cerrada detrás del login**, **sin pagos** y con **links de YouTube Shorts por ejercicio** para ver la técnica dentro de la app.

- Frontend: **Vercel** (carpeta `frontend/`).
- Backend: **Render** Web Service (carpeta `backend/`).
- Base de datos: **Neon** (se reutiliza el proyecto/branch existente, limpio).

> Importante: **nunca ejecutes `npm run seed` en producción**. Ese script usa `sync({ force: true })` y borra todas las tablas. El esquema se mantiene con migraciones.

---

## 1. Limpiar la base Neon (lo hace Karol manualmente)

La limpieza se hace desde la consola SQL de Neon o con `psql`, sobre el branch que se va a usar en producción. **No se borran tablas ni `SequelizeMeta`**, solo se vacían los datos de la app:

```sql
TRUNCATE TABLE
  scheduled_routines,
  routine_weight_logs,
  completed_workouts,
  walks,
  checks,
  favorites,
  purchases,
  user_packs,
  personalized_requests,
  notification_settings,
  routines,
  sub_packs,
  packs,
  free_contents,
  coupons,
  users
RESTART IDENTITY CASCADE;
```

Verificar después:

```sql
SELECT count(*) FROM users;
SELECT count(*) FROM packs;
```

Comprobar que las migraciones estén al día (desde `backend/`, con el host **directo** de Neon en `DB_HOST`):

```bash
npm run migrate:status
# Solo si falta alguna migración:
npm run migrate
```

> La migración `20261224000000-add-personalized-packs-and-routine-active.js` agrega columnas nuevas (`packs.isPersonalized`, `packs.ownerUserId`, `routines.isActive`) y es **obligatoria** antes de desplegar el backend con planes personalizados privados y rutinas habilitadas/deshabilitadas. Es aditiva y no borra datos.
>
> La migración `20261224120000-create-scheduled-routines.js` crea la tabla `scheduled_routines` del calendario semanal y también es **obligatoria** antes de desplegar el backend con el calendario. Es aditiva y no borra datos.
>
> La migración `20261224130000-add-photos-to-checks.js` agrega las columnas `checks.photoData` y `checks.photoMime` para las fotos de los checks y es **obligatoria** antes de desplegar el backend con subida de fotos. Es aditiva y no borra datos.

En una base Neon existente, la migración inicial puede estar marcada como aplicada; ver `backend/MIGRATIONS.md`. Si la tabla `coupons` no existe, hay que correr la migración correspondiente.

### Hosts de Neon

- **Runtime de la API (Render)**: usar el host **pooler** (`ep-...-pooler.<region>.aws.neon.tech`).
- **Migraciones / limpieza manual**: usar el host **directo** (sin `-pooler`).

La contraseña nueva de Neon va solo en las variables de entorno de Render y en `backend/.env` local (que está en `.gitignore`). No se comparte por chat ni se commitea.

---

## 2. Crear la cuenta de administradora (Karol)

Hay dos formas; alcanza con una.

### Opción A: desde la app (recomendado)

1. Desplegar backend y frontend (pasos 3 y 4).
2. Abrir la URL de Vercel. Como la tabla `users` está vacía, `/ingresar` muestra el botón **Crear cuenta de administradora** (o entrar directo a `/setup-admin`).
3. Completar nombre, email y contraseña. Se crea el usuario con `role = "admin"` y se inicia sesión automáticamente.
4. A partir de ese momento el alta inicial queda deshabilitada para siempre (devuelve 403).

### Opción B: por CLI (fallback)

Desde `backend/`, con las variables de conexión apuntando a la base de producción (host directo o pooler):

```bash
npm run create:admin -- --name=Karol --email=karol@ejemplo.com --password=unaClaveLarga
```

El script crea la admin o actualiza la existente con ese email, sin tocar el esquema ni borrar datos.

---

## 3. Backend en Render

Crear un **Web Service** apuntando al repositorio:

- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Instance Type**: Free (se suspende a los 15 min de inactividad; el primer request puede tardar ~1 min) o Starter pago (~US$7/mes) para evitarlo.

### Variables de entorno

| Variable | Valor |
|---|---|
| `DB_NAME` | nombre de la base en Neon |
| `DB_USER` | usuario de Neon |
| `DB_PASSWORD` | contraseña nueva de Neon |
| `DB_HOST` | host **pooler** de Neon |
| `DB_PORT` | `5432` |
| `JWT_SECRET` | string largo y aleatorio nuevo (no reutilizar el de desarrollo) |
| `JWT_EXPIRES_IN` | `30d` |
| `CLIENT_URL` | `https://<tu-proyecto>.vercel.app` (admite varios separados por coma) |
| `PAYMENTS_ENABLED` | `false` |
| `REGISTRATION_OPEN` | `false` |

Notas:

- Render asigna `PORT` automáticamente; no hace falta definirlo.
- `backend/src/config/database.js` activa SSL automáticamente para hosts que no sean `localhost`/`127.0.0.1`. Si hiciera falta forzarlo, agregar `DB_SSL=true`.
- El servidor exige JWT en toda la API salvo `GET /api/health`, `POST /api/auth/login`, `GET /api/auth/setup-status` y `POST /api/auth/setup-admin`.
- `POST /api/auth/register` devuelve 403 mientras `REGISTRATION_OPEN=false`.
- `POST /api/compras` y `POST /api/compras/previsualizar-precio` devuelven 403 mientras `PAYMENTS_ENABLED=false`.

---

## 4. Frontend en Vercel

Importar el repositorio en Vercel:

- **Root Directory**: `frontend`
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- Las rutas de React Router ya tienen fallback SPA mediante `frontend/vercel.json` (`rewrites` a `/index.html`).

### Variables de entorno (Production)

| Variable | Valor |
|---|---|
| `VITE_API_URL` | `https://<tu-servicio>.onrender.com/api` |
| `VITE_PAYMENTS_ENABLED` | `false` |
| `VITE_MAP_TILE_URL` | opcional; por defecto usa OpenStreetMap |

Después del primer deploy de Vercel, copiar la URL final y cargarla en `CLIENT_URL` en Render (y redeploy/restart del backend para que tome el valor).

---

## 5. Verificación manual mínima

1. `GET https://<render>.onrender.com/api/health` responde `{ "ok": true, ... }`.
2. Sin sesión, cualquier ruta del frontend redirige a `/ingresar`; `/crear-cuenta` redirige a `/ingresar`.
3. `GET /api/packs` sin token devuelve 401.
4. Crear la admin (si no existe) o iniciar sesión con Karol.
5. En **Usuarios / alumnos → Nueva clienta**: crear una clienta con contraseña temporal y asignarle un pack.
6. Iniciar sesión con la clienta; en **Perfil → Cambiar contraseña** reemplazar la temporal.
7. En **Packs de entrenamiento**, editar una rutina y cargar un link de YouTube Shorts en uno o más ejercicios. Probar links inválidos: el backend debe responder 400.
8. En el detalle del subpack, una rutina bloqueada no debe exponer `videoUrl` de la rutina ni de sus ejercicios (revisar la respuesta de `GET /api/packs/sub-packs/:id` en Network).
9. Con la clienta, entrar a la rutina: **Ver técnica** abre el Short en un modal vertical sin salir de la app. Dentro del modo entreno, **Ver técnica** también debe abrir el modal sin perder el borrador ni el descanso.
10. En el detalle de un subpack, el botón dice **Coordinar mi pack**, el precio se muestra como **Precio de referencia** y el checkout muestra exactamente: *"Habla con Karol, que te asignará tu pack de entrenamiento."*
11. En admin, las secciones **Compras** y **Cupones** quedan ocultas del menú; en cuenta, **Mis compras** también.
12. Con una clienta que tenga un pack activo, en **Calendario**: asignar una rutina a un día, recargar y verificar que persiste; moverla a otro día; quitar una rutina; y en un día pasado usar **Mover a hoy**.
13. Con una clienta, en **Checks**: crear uno público con una foto desde el celular (probar **Abrir cámara** y **Elegir de galería**) y otro desde la computadora (**Subir imagen**); verificar que la foto aparece en **Mis checks** y en **Comunidad**, y que un check privado con foto solo se ve con su propia sesión.

---

## 6. Reactivar pagos o registro más adelante

Sin cambios de código, solo variables de entorno:

- Pagos: `PAYMENTS_ENABLED=true` en Render y `VITE_PAYMENTS_ENABLED=true` en Vercel (redeploy del frontend).
- Registro público: `REGISTRATION_OPEN=true` en Render.

---

## 7. Desarrollo local

En `backend/.env`: agregar `PAYMENTS_ENABLED=false` y `REGISTRATION_OPEN=false`, y actualizar la contraseña de Neon si se usa la base real.

En `frontend/.env`: agregar `VITE_PAYMENTS_ENABLED=false`.

Comandos útiles (desde `backend/`):

```bash
npm run dev               # API en http://localhost:4000
npm run create:admin -- --email=... --password=... --name=Karol
npm run migrate:status
```
