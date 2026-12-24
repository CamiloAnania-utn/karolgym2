# Migraciones (sequelize-cli)

Hasta la Fase 0, el schema de la base se creaba/modificaba con `sequelize.sync()` al
arrancar el servidor. Con datos reales en producción eso es peligroso: un cambio en un
modelo podría alterar o borrar columnas con datos. De acá en adelante **el schema se
maneja con migraciones**, y `sync()` quedó comentado en `src/server.js`.

## Configuración

- `backend/.sequelizerc` apunta a:
  - migraciones → `backend/migrations/`
  - seeders → `backend/src/seed/`
  - config → `backend/src/config/config.js` (reutiliza la conexión de
    `src/config/database.js`; no duplica lógica ni variables de entorno)
- Ambiente por defecto: `development` (lee el `.env` de `backend/`).

## Comandos (correr desde `backend/`)

```bash
npm run migrate          # aplica migraciones pendientes
npm run migrate:status   # muestra qué está aplicada y qué no
npm run migrate:undo     # revierte la última migración aplicada
```

## Migración inicial: `20261020000000-initial-schema.js`

Es una **fotografía** del schema que creaba `sequelize.sync()`: las 13 tablas
(users, packs, sub_packs, routines, free_contents, purchases, user_packs, favorites,
checks, completed_workouts, walks, personalized_requests, notification_settings) con
sus columnas, tipos, defaults, índices y foreign keys idénticos a los del sync actual.

Se verificó contra una base local vacía: el schema generado por la migración es
idéntico (columna por columna, constraint por constraint) al generado por `sync()`.

## ⚠️ Cómo marcar esta migración como aplicada en Neon (producción)

La base de Neon **ya tiene todo el schema** (lo creó `sync()` con los años). Si alguien
corriera `npm run migrate` contra Neon sin estos pasos, la migración inicial intentaría
crear tablas que ya existen y fallaría. Para "marcarla" como ya aplicada **sin crear
nada**, hay que insertar su nombre en la tabla `SequelizeMeta` a mano.

Pasos:

1. Conectarse a Neon. Opción A: desde el SQL Editor del dashboard de Neon.
   Opción B: desde la terminal con `psql` usando el connection string:

   ```bash
   psql "<TU_DATABASE_URL_DE_NEON>"
   ```

2. Crear la tabla de tracking de Sequelize (por si no existe; es idempotente):

   ```sql
   CREATE TABLE IF NOT EXISTS "SequelizeMeta" (
     "name" VARCHAR(255) NOT NULL UNIQUE PRIMARY KEY
   );
   ```

3. Insertar el nombre exacto del archivo de migración:

   ```sql
   INSERT INTO "SequelizeMeta" (name)
   VALUES ('20261020000000-initial-schema.js')
   ON CONFLICT DO NOTHING;
   ```

4. Verificar:

   ```sql
   SELECT * FROM "SequelizeMeta";
   ```

   Debe aparecer una fila con `20261020000000-initial-schema.js`.

Con eso, `npm run migrate` contra Neon no intentará re-crear nada y solo correrá las
migraciones **nuevas** que se agreguen a partir de ahora. La migración
`20261021032921-create-coupons.js` (tabla `coupons`) sí debe ejecutarse en Neon si la
base todavía no tiene la tabla; `npm run migrate` la aplica automáticamente una vez que
la inicial está marcada.

## Migraciones agregadas después de la inicial

Correr `npm run migrate` desde `backend/` las aplica en orden:

| Migración | Qué hace |
|---|---|
| `20261021032921-create-coupons.js` | Crea la tabla `coupons` (cupones de descuento). |
| `20261218030000-add-unique-order-to-routines.js` | Índice único `(subPackId, order)` en `routines`: el día no puede repetirse dentro de un subpack. Antes de aplicarla, verificar que no existan duplicados (`GROUP BY "subPackId", "order" HAVING COUNT(*) > 1`). |
| `20261218040000-add-coupon-and-transfer-fields-to-purchases.js` | Agrega `purchases.couponId` (FK a `coupons`, `SET NULL`) y `purchases.transferSentAt` (marca de aviso de transferencia). |
| `20261218050000-add-summary-fields-to-completed-workouts.js` | Agrega `completed_workouts.durationSeconds` y `completed_workouts.comment` para el resumen del entreno. |
| `20261218060000-add-exercises-to-routines.js` | Agrega `routines.exercises` (JSONB) con la lista planificada de ejercicios y series (`[{ name, sets }]`). |
| `20261224000000-add-personalized-packs-and-routine-active.js` | Agrega `packs.isPersonalized`, `packs.ownerUserId` (único, FK a `users`, `SET NULL`) para el plan privado de cada clienta y `routines.isActive` (default `true`) para habilitar/deshabilitar rutinas sin borrarlas. Todo aditivo. |
| `20261224120000-create-scheduled-routines.js` | Crea la tabla `scheduled_routines` (`userId`, `routineId`, `scheduledDate` DATEONLY, FKs con `CASCADE`) con índice único `(userId, routineId, scheduledDate)` e índice `(userId, scheduledDate)` para el calendario semanal. Todo aditivo. |
| `20261224130000-add-photos-to-checks.js` | Agrega `checks.photoData` (BYTEA) y `checks.photoMime` (STRING 50) para guardar la foto opcional subida en cada check. Todo aditivo. |

Estado local actual: `20261020000000-initial-schema.js` quedó marcada como aplicada en
`SequelizeMeta` (la base ya tenía el schema) y las migraciones hasta `20261224000000` están
aplicadas. Las migraciones nuevas deben correrse con `npm run migrate` desde `backend/`;
`npm run migrate:status` muestra cuáles faltan.

## Reglas de seguridad

- **Nunca** correr `db:migrate` contra Neon sin antes leer la migración y entender qué
  hace. Preferir siempre: migrar primero en una base local vacía y comparar el schema.
- Toda migración nueva debe tener un `down` pensado (que no borre datos de usuario).
- La migración inicial solo se aplica en bases nuevas (locales/dev); en Neon se marca
  manualmente con el procedimiento de arriba.
