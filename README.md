# 🧡 KAROLGYM

App de entrenamiento personal: contenido gratuito, packs de entrenamiento, cuenta de usuario
con calendario semanal de rutinas, favoritos, historial, caminatas con cronómetro, checks de
comunidad, planes personalizados 1:1, y un panel de administración completo.

**Stack**: React + Vite + Tailwind (frontend) · Express + Sequelize + PostgreSQL (backend).

Este proyecto ya fue probado de punta a punta (instalación, migraciones, seed, y un flujo completo de
compra → confirmación de admin → activación del pack) antes de entregarse.

---

## 1. Requisitos

- Node.js 18 o superior
- PostgreSQL 14 o superior corriendo localmente (o accesible por red)

## 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Editá `.env` con los datos de tu base de datos:

```
DB_NAME=karolgym
DB_USER=postgres
DB_PASSWORD=tu_password
DB_HOST=127.0.0.1
DB_PORT=5432
JWT_SECRET=un_string_largo_y_random
```

Creá la base de datos (una sola vez):

```bash
createdb karolgym
# o, desde psql:  CREATE DATABASE karolgym;
```

Creá el esquema con migraciones (recomendado, ver `backend/MIGRATIONS.md`):

```bash
npm run migrate
```

Cargá datos de ejemplo (un admin, una usuaria demo, packs con rutinas y contenido gratuito).
También podés cargar solo las alumnas demo sin borrar datos con `npm run seed:users`:

```bash
npm run seed
```

Esto deja creados:
- **Admin** → `admin@karolgym.com` / `admin1234`
- **Usuaria demo** → `demo@karolgym.com` / `usuario1234`

Arrancá el servidor:

```bash
npm run dev
```

La API queda en `http://localhost:4000/api`. Podés chequear que esté viva en
`http://localhost:4000/api/health`.

> ⚠️ `npm run seed` borra y recrea todas las tablas (`sequelize.sync({ force: true })`).
> Usalo solo en desarrollo. En una base con datos reales usá `npm run migrate` y nunca `seed`.

## 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

La app queda en `http://localhost:5173`, con el proxy de Vite ya configurado para pegarle a
`http://localhost:4000` sin problemas de CORS en desarrollo.

Iniciá sesión con el admin (`admin@karolgym.com` / `admin1234`) y vas a ver el link **"Panel"**
en la barra de navegación para entrar al panel de administración en `/admin`.

---

## 4. Estructura del proyecto

```
karolgym/
├── backend/
│   └── src/
│       ├── config/database.js       # conexión Sequelize
│       ├── models/                  # User, Pack, SubPack, Routine, Purchase, etc.
│       ├── controllers/             # lógica de cada recurso
│       ├── routes/                  # endpoints agrupados por recurso
│       ├── middleware/auth.js       # requireAuth / requireAdmin / attachUserIfPresent
│       ├── seed/seed.js             # datos de ejemplo
│       └── server.js                # punto de entrada
└── frontend/
    └── src/
        ├── api/client.js            # instancia de axios con el token
        ├── context/AuthContext.jsx  # sesión del usuario
        ├── layouts/                 # Public / Account / Admin
        ├── components/              # piezas reutilizables (cards, badges, etc.)
        └── pages/
            ├── *.jsx                 # páginas públicas (home, packs, checkout, etc.)
            ├── account/              # perfil, mis packs, calendario, favoritos, historial, caminatas, checks
            └── admin/                # estadísticas, CRUD de packs, contenido gratis, compras, usuarios, personalizados
```

## 5. Cómo está organizado el modelo de datos (resumen)

- **Pack** = la carpeta general (ej. "Full Body Fem"). No tiene precio propio.
- **SubPack** = la versión comprable (ej. "Inicial — 2 días"). Tiene precio, nivel y días/semana propios.
- **Routine** = un día de entrenamiento = **un solo video** ya editado con todo adentro. El campo
  `order` identifica el día dentro del subpack y es único por subpack (el día 1 es la vista previa
  gratis; las demás requieren el pack activo). `exercises` guarda la lista planificada
  (`[{ name, sets }]`) que se precarga al iniciar el modo entreno.
- **RoutineWeightLog** = series registradas por ejercicio con peso, repeticiones y número de serie;
  alimentan el entreno guiado y la comparación semanal.
- **ScheduledRoutine** = rutina activa asignada por la clienta a un día concreto de su calendario
  semanal (`scheduledDate` en formato `YYYY-MM-DD`). Una rutina puede estar una vez por semana; se
  puede mover a otro día o quitar del calendario.
- **Purchase** → cuando se confirma (manual para transferencia, o automática si se integra el webhook
  de Mercado Pago) crea un **UserPack**, que es lo que activa el pack para ese usuario. Un usuario
  puede tener varios `UserPack` activos al mismo tiempo. La compra guarda el cupón aplicado
  (`couponId`) y el aviso de transferencia (`transferSentAt`, `transferProofUrl`).
- **CompletedWorkout** guarda fecha, duración (`durationSeconds`) y comentario de desempeño.
- **Coupon** descuenta porcentual o fijo; su uso se valida y consume de forma atómica dentro de la
  transacción de compra y se devuelve si la compra se rechaza.
- **FreeContent** se puede ver sin cuenta, pero el campo `videoUrl` nunca viaja en el listado y solo
  se entrega en el detalle si hay sesión — así se cumple la regla de "mirar sin cuenta, reproducir
  con cuenta".

## 6. Qué es un primer corte funcional y qué falta profundizar

Lo que ya funciona de punta a punta: registro/login, navegación de contenido gratis con el gate de
login para reproducir, catálogo de packs → subpacks → rutinas, compra (Mercado Pago queda como
integración pendiente — el flujo de transferencia es 100% funcional con confirmación manual desde el
panel), cupones con validación atómica, activación automática de packs, cuenta de usuario completa,
"Mis compras" con seguimiento de transferencias, entreno guiado que arranca con los ejercicios y
series planificados en la rutina, con series editables/eliminables, descanso configurable con alarma
sonora y vibración al terminar, resumen final con volumen y comparación ilustrada, comentario de
desempeño en el historial, transiciones suaves, calendario semanal con rutinas ubicadas por día
(arrastrar o tocar rutina y día) y opción de mover rutinas salteadas a hoy, caminatas con
cronómetro, checks con muro de comunidad (sin textos vacíos, con foto opcional desde la cámara o
galería del celular y desde el almacenamiento en la computadora), solicitud de personalizados, y el
panel de administración con CRUD completo de packs/subpacks/rutinas (incluidos ejercicios y series
por día, con orden validado), contenido gratis, gestión de compras, usuarios y estadísticas.

Quedan como siguientes pasos (señalados también en el documento original como decisiones pendientes):

1. **Integración real de Mercado Pago** (Checkout Pro o API de pagos + webhook de confirmación).
2. **Subida de más archivos**: las fotos de los checks ya se suben desde el navegador y se guardan en
   PostgreSQL (redimensionadas y comprimidas). `videoUrl`, `coverImageUrl`, `thumbnailUrl` y el
   comprobante de transferencia siguen cargándose como URLs de texto. Para esos archivos habría que
   sumar almacenamiento (ej. S3/Cloudinary) + endpoints de upload.
3. **Notificaciones push/email reales**: la configuración de recordatorios (noche anterior / mismo día)
   ya se guarda por usuario; falta el servicio que efectivamente las dispare.
4. **Generación del "check de caminata" como PNG** para compartir en Instagram.
5. **Notificaciones de descanso en segundo plano**: el aviso sonoro/vibración del entreno funciona
   mientras la pestaña está abierta; con la app en segundo plano o pantalla bloqueada depende de las
   limitaciones del navegador.

Decime por cuál de estos seguimos y lo armamos.
