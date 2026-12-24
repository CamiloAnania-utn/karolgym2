# KAROLGYM — Guía del proyecto

## Qué representa la app

KAROLGYM es una plataforma digital de entrenamiento personal orientada a acompañar a las usuarias en su rutina, progreso y relación con la entrenadora. Centraliza contenido gratuito, packs de entrenamiento pagos, rutinas en video, seguimiento de actividad, caminatas, checks de comunidad y solicitudes de planes personalizados. También incluye un panel administrativo para gestionar contenido, alumnas, compras y cupones.

Desde el punto de vista técnico, es una **aplicación web responsive (SPA) preparada para usarse desde el navegador del celular**, además de tablets y escritorio. No es una aplicación móvil nativa ni está construida con React Native, Flutter, Swift o Kotlin. La experiencia móvil se apoya en navegación adaptable, reproducción de video, cronómetro de caminatas, historial y acceso a las rutinas desde cualquier lugar.

Su modelo de negocio combina contenido abierto para captar usuarias, productos de entrenamiento comprables por niveles y una propuesta personalizada 1:1. Las transferencias se confirman manualmente desde administración; Mercado Pago todavía es una integración pendiente.

## Tecnologías utilizadas

### Frontend

- **React 18** y **React DOM** para la interfaz.
- **React Router 6** para las rutas públicas, privadas y administrativas.
- **Vite 5** como servidor de desarrollo y generador del build.
- **Axios** para consumir la API REST.
- **Tailwind CSS 3**, PostCSS y Autoprefixer para los estilos.
- JavaScript y JSX con módulos ES; no utiliza TypeScript.
- JWT persistido en `localStorage` bajo la clave `karolgym_token`.

### Backend

- **Node.js 18+** y **Express 4** para la API REST.
- **Sequelize 6** como ORM y **sequelize-cli** para migraciones.
- **PostgreSQL 14+** como base de datos relacional.
- **JSON Web Token** para autenticación y **bcryptjs** para hash de contraseñas.
- **CORS**, **dotenv** y **Multer** (instalado, pero la carga de archivos aún no está implementada).
- Middlewares propios: `auth.js` (JWT/roles), `security.js` (cabeceras y rate limit en memoria) y `asyncHandler.js` (envuelve handlers async para el manejo central de errores).
- CommonJS en todo el backend.

## Arquitectura general

```text
Navegador web responsive
        |
        v
React + Vite + Tailwind  ---- Axios + JWT ---->  Express REST API
                                                       |
                                                       v
                                              Controladores y servicios
                                                       |
                                                       v
                                               Sequelize ORM
                                                       |
                                                       v
                                                  PostgreSQL
```

El proyecto es un monorepo simple sin gestor de workspaces: frontend y backend tienen sus propios `package.json`, dependencias y variables de entorno.

```text
karolgym/
├── backend/
│   ├── migrations/              # Esquema y cambios versionados de PostgreSQL
│   ├── src/
│   │   ├── config/              # Conexión Sequelize y configuración de CLI
│   │   ├── controllers/         # Lógica HTTP de cada recurso
│   │   ├── middleware/          # auth.js, security.js (cabeceras/rate limit), asyncHandler.js
│   │   ├── models/              # Modelos y asociaciones Sequelize (incluye RoutineWeightLog y ScheduledRoutine)
│   │   ├── routes/              # Definición de endpoints
│   │   ├── seed/                # Datos demo destructivos para desarrollo
│   │   ├── services/            # Precios/cupones y progreso
│   │   └── server.js            # Entrada de Express y montaje de rutas
│   ├── .env.example
│   └── MIGRATIONS.md
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Axios, URL base y token Bearer
│   │   ├── components/          # Cards, video, badges y guards
│   │   ├── context/             # Sesión mediante AuthContext
│   │   ├── layouts/             # Layouts público, cuenta y admin
│   │   ├── pages/               # Páginas públicas y de compra
│   │   ├── pages/account/       # Perfil, packs, progreso y actividad
│   │   ├── pages/admin/         # Panel de administración
│   │   ├── App.jsx              # Mapa de rutas del cliente
│   │   └── index.css            # Tailwind y clases compartidas
│   ├── tailwind.config.js       # Identidad visual responsive
│   └── vite.config.js           # Puerto 5173 y proxy a la API
└── README.md
```

### Flujo de una solicitud

1. Una página React ejecuta una llamada mediante `frontend/src/api/client.js`.
2. El interceptor de Axios agrega `Authorization: Bearer <token>` si existe sesión.
3. Express recibe la solicitud bajo `/api` y la deriva al router correspondiente.
4. Los middlewares validan el JWT, adjuntan el usuario o exigen rol administrador.
5. El controlador aplica reglas de negocio, usa modelos/servicios y devuelve JSON.
6. Sequelize ejecuta las operaciones sobre PostgreSQL.

## Modelo de dominio

- **User**: cuenta de usuaria o administradora; guarda autenticación, rol y perfil.
- **Pack**: agrupador general de un programa; no tiene precio propio. Los packs personalizados (`isPersonalized = true`) son privados, no se publican, pertenecen a una única clienta (`ownerUserId`, único) y llevan su nombre. No aparecen en el catálogo público ni en el listado de packs del admin.
- **SubPack**: versión comprable del pack. Define precio, nivel, días por semana y publicación. El plan personalizado usa un subpack interno no publicado ("Rutinas personalizadas", precio 0) que solo puede ver su dueña con `UserPack` activo.
- **Routine**: día de entrenamiento asociado a un subpack, normalmente con un único video completo. `order` es el número de día y no se repite dentro del mismo subpack (índice único en base). `exercises` guarda la lista planificada (`[{ name, sets }]`) que precarga el modo entreno. `isActive` permite habilitar/deshabilitar una rutina sin borrarla; las deshabilitadas no se muestran ni se pueden reproducir/registrar para las clientas (el historial previo se conserva).
- **Purchase**: compra pendiente, confirmada o rechazada. Al confirmarla se habilita el acceso. Guarda `couponId` si aplicó un cupón con descuento, `transferProofUrl` y `transferSentAt` cuando la usuaria avisa que transfirió.
- **UserPack**: derecho de acceso de una usuaria a un subpack; pueden coexistir varios activos.
- **FreeContent**: contenido gratuito. Sus metadatos son públicos, pero el listado nunca expone `videoUrl` y reproducir el video requiere sesión.
- **Favorite**, **CompletedWorkout** y **NotificationSetting**: favoritos, historial/progreso y recordatorios. `CompletedWorkout` guarda `completedAt`, `durationSeconds` y `comment`.
- **Walk**: caminatas con duración y métricas de actividad.
- **Check**: publicaciones privadas o visibles en el muro de comunidad. El texto (`note`) es obligatorio; la foto es opcional y se sube como archivo (`photoData` BYTEA + `photoMime`, con `photoUrl` legado). El listado y el muro devuelven `hasPhoto` sin incluir los bytes.
- **PersonalizedRequest**: solicitud y revisión de planes personalizados 1:1.
- **Coupon**: descuentos porcentuales o fijos, vigencia, estado y límite de usos.
- **RoutineWeightLog**: series registradas por rutina/ejercicio con `weightKg`, `repetitions`, `setNumber` y `performedAt`; alimentan el entreno guiado y la comparación semanal.
- **ScheduledRoutine**: rutina de un `UserPack` activo asignada por la clienta a una fecha concreta (`scheduledDate`, `DATEONLY`). Dentro de una misma semana cada rutina puede tener una sola asignación: al reagendarla se mueve la existente y al sacarla se elimina. Las rutinas inactivas o sin `UserPack` activo no se listan ni se pueden asignar/mover.

Reglas importantes:

- La relación principal del catálogo es `Pack -> SubPack -> Routine`.
- El `order` de rutinas es único por subpack (validación en controlador + índice único en base); si no se envía, se asigna el siguiente número libre. En subpacks también se valida que el orden no se repita dentro del pack.
- Los precios se calculan en el servidor; el cliente no determina el importe final.
- La primera rutina (`order === 1`) funciona como vista previa, pero requiere cuenta para reproducirse.
- Las demás rutinas requieren un `UserPack` activo. Lo mismo aplica a registrar pesos, terminar un entreno y marcar completado en el historial.
- Las compras comienzan como pendientes y la confirmación administrativa crea el acceso al pack. No se puede confirmar una compra rechazada ni rechazar una confirmada.
- Los cupones se previsualizan antes de comprar y su descuento nunca supera el precio base. La validación y el consumo de usos son atómicos (transacción con lock); si la compra se rechaza, se devuelve el uso.
- El listado público de contenido gratuito no incluye `videoUrl` y muestra todo el contenido cargado (no hay estado borrador); el detalle solo entrega `videoUrl` con sesión (`attachUserIfPresent`). En el panel, el formulario de contenido gratuito solo pide Título, Tipo de ejercicio (con opción de agregar uno nuevo), URL del video de YouTube Shorts y Descripción opcional; al guardar se publica automáticamente y se conservan los campos previos (miniatura, duración) si existían.
- Registrar un entreno con `POST /api/cuenta/historial` no duplica la misma rutina el mismo día y valida existencia y acceso.
- Los checks requieren siempre un texto no vacío (se recorta antes de guardar), tanto públicos como privados; el muro de comunidad además excluye notas vacías. `POST /api/checks` acepta `multipart/form-data` con una foto opcional (campo `photo`; JPG, PNG, WebP o GIF, hasta 8 MB) además del texto. El backend valida los magic bytes, guarda la imagen en PostgreSQL y la entrega solo con sesión en `GET /api/checks/:id/photo`; si el check es privado, solo su dueña o admin pueden verla. En el navegador la foto se redimensiona a máx. 1600 px en JPEG antes de subirla; en celular/tablet se ofrecen cámara (`capture="environment"`) y galería, en computadora solo selector de archivo.
- Las fechas del calendario viajan como `YYYY-MM-DD` sin hora ni zona horaria. El backend valida fechas reales, exige que la rutina siga activa y pertenezca a un `UserPack` activo de la usuaria, y evita que una misma rutina quede dos veces en la misma semana. El calendario no modifica el historial ni marca entrenamientos completados.

## Endpoints de la API

La URL base local es `http://localhost:4000/api`.

Leyenda de acceso:

- **Público**: no necesita token.
- **Opcional**: funciona sin sesión y adapta la respuesta si recibe un token válido.
- **Usuario**: requiere `Authorization: Bearer <JWT>`.
- **Admin**: requiere JWT de un usuario con `role = "admin"`.

### Salud y autenticación

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| GET | `/api/health` | Público | Verificar que la API esté activa |
| POST | `/api/auth/register` | Público | Registrar una cuenta |
| POST | `/api/auth/login` | Público | Iniciar sesión y obtener JWT |
| GET | `/api/auth/me` | Usuario | Obtener la usuaria autenticada |

### Catálogo y rutinas

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| GET | `/api/packs` | Público | Listar packs publicados |
| GET | `/api/packs/:slug` | Público | Obtener un pack por slug |
| GET | `/api/packs/sub-packs/:id` | Opcional | Ver subpack y disponibilidad de rutinas |
| GET | `/api/packs/routines/:id` | Usuario | Reproducir una rutina si tiene acceso |

### Contenido gratuito

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| GET | `/api/contenido-gratis` | Público | Listar contenido; admite filtro por categoría; nunca incluye `videoUrl` |
| GET | `/api/contenido-gratis/:id` | Opcional | Ver detalle; el `videoUrl` solo se entrega con sesión |

### Compras y cupones

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| POST | `/api/compras/previsualizar-precio` | Usuario | Calcular precio y validar cupón |
| POST | `/api/compras` | Usuario | Crear una compra pendiente |
| POST | `/api/compras/:id/transferencia-enviada` | Usuario | Marcar transferencia enviada (acepta `transferProofUrl` opcional) y guardar `transferSentAt` |
| GET | `/api/compras/mias` | Usuario | Consultar compras propias con subpack, pack y cupón |

### Cuenta, favoritos y progreso

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| GET | `/api/cuenta/perfil` | Usuario | Obtener perfil |
| PUT | `/api/cuenta/perfil` | Usuario | Actualizar perfil |
| PUT | `/api/cuenta/notificaciones` | Usuario | Configurar recordatorios |
| GET | `/api/cuenta/packs-activos` | Usuario | Listar packs habilitados |
| GET | `/api/cuenta/favoritos` | Usuario | Listar favoritos |
| POST | `/api/cuenta/favoritos` | Usuario | Agregar favorito |
| DELETE | `/api/cuenta/favoritos/:id` | Usuario | Eliminar favorito |
| GET | `/api/cuenta/historial` | Usuario | Consultar entrenamientos completados con duración y comentario |
| POST | `/api/cuenta/historial` | Usuario | Registrar una rutina completada (valida acceso y evita duplicados del día) |
| PUT | `/api/cuenta/historial/:id/comentario` | Usuario | Editar el comentario de desempeño de un entreno propio |
| GET | `/api/cuenta/progreso` | Usuario | Obtener totales, actividad y racha de semanas consecutivas |
| GET | `/api/cuenta/siguiente-rutina` | Usuario | Sugerir la próxima rutina |
| GET | `/api/cuenta/calendario` | Usuario | Listar asignaciones de una semana (`start` y `end` en `YYYY-MM-DD`) de rutinas activas accesibles |
| POST | `/api/cuenta/calendario` | Usuario | Asignar (o mover dentro de la semana) una rutina a un día |
| PUT | `/api/cuenta/calendario/:id` | Usuario | Mover una asignación propia a otro día; 409 si la rutina ya está esa semana |
| DELETE | `/api/cuenta/calendario/:id` | Usuario | Quitar una asignación propia del calendario |
| GET | `/api/cuenta/rutinas/:routineId/pesos` | Usuario | Listar pesos de la semana actual y anterior de una rutina accesible |
| POST | `/api/cuenta/rutinas/:routineId/pesos` | Usuario | Registrar un peso manual (asigna `setNumber` automático) |
| POST | `/api/cuenta/rutinas/:routineId/entreno` | Usuario | Finalizar entreno: guarda series, `CompletedWorkout` con duración y comentario |
| DELETE | `/api/cuenta/pesos/:id` | Usuario | Eliminar un registro de peso propio |

### Caminatas, comunidad y personalizados

| Método | Endpoint | Acceso | Función |
|---|---|---|---|
| POST | `/api/caminatas` | Usuario | Iniciar una caminata |
| PUT | `/api/caminatas/:id` | Usuario | Actualizar/finalizar una caminata |
| GET | `/api/caminatas` | Usuario | Listar caminatas propias |
| GET | `/api/checks/comunidad` | Público | Ver el muro público de comunidad |
| POST | `/api/checks` | Usuario | Crear un check (texto obligatorio; foto opcional por `multipart/form-data` en el campo `photo`) |
| GET | `/api/checks/mios` | Usuario | Listar checks propios (incluye `hasPhoto`) |
| GET | `/api/checks/:id/photo` | Usuario | Ver la foto de un check público o propio (privado solo dueña/admin) |
| POST | `/api/personalizados` | Usuario | Solicitar un plan personalizado |
| GET | `/api/personalizados/mias` | Usuario | Consultar solicitudes propias |

### Administración

Todos estos endpoints requieren acceso **Admin**.

| Método | Endpoint | Función |
|---|---|---|
| GET/POST | `/api/admin/packs` | Listar todos los packs / crear pack |
| PUT/DELETE | `/api/admin/packs/:id` | Editar / eliminar pack |
| POST | `/api/admin/sub-packs` | Crear subpack |
| PUT/DELETE | `/api/admin/sub-packs/:id` | Editar / eliminar subpack |
| POST | `/api/admin/sub-packs/:id/duplicar` | Duplicar subpack con sus rutinas |
| POST | `/api/admin/rutinas` | Crear rutina |
| PUT/DELETE | `/api/admin/rutinas/:id` | Editar / eliminar rutina |
| POST | `/api/admin/rutinas/:id/duplicar` | Duplicar rutina |
| GET/POST | `/api/admin/contenido-gratis` | Listar / crear contenido gratuito |
| PUT/DELETE | `/api/admin/contenido-gratis/:id` | Editar / eliminar contenido gratuito |
| GET | `/api/admin/compras` | Listar y filtrar compras (incluye cupón y aviso de transferencia) |
| POST | `/api/admin/compras/:id/confirmar` | Confirmar compra pendiente y habilitar pack (409 si ya estaba confirmada/rechazada) |
| POST | `/api/admin/compras/:id/rechazar` | Rechazar compra pendiente y devolver el uso del cupón (409 si ya estaba confirmada/rechazada) |
| GET/POST | `/api/admin/usuarios` | Listar usuarias / crear cuenta de clienta |
| GET/POST | `/api/admin/usuarios/:id/plan-personalizado` | Consultar / crear-o-activar el pack personalizado privado de una clienta (acepta `requestId` para vincular una solicitud aprobada y pasarla a `activo`) |
| GET | `/api/admin/usuarios/:id` | Ver detalle, packs activos y plan personalizado de una clienta |
| POST | `/api/admin/usuarios/toggle-pack` | Activar o desactivar acceso a un pack |
| GET | `/api/admin/personalizados` | Listar solicitudes personalizadas |
| PUT | `/api/admin/personalizados/:id` | Revisar/actualizar una solicitud |
| GET/POST | `/api/admin/cupones` | Listar / crear cupones |
| PUT/DELETE | `/api/admin/cupones/:id` | Editar / eliminar cupón |
| GET | `/api/admin/pendientes` | Obtener acciones pendientes del dashboard |
| GET | `/api/admin/estadisticas` | Obtener métricas generales |

## Navegación del frontend

- **Públicas**: `/`, `/gratis`, `/gratis/:id`, `/packs`, `/packs/:slug`, `/sub-packs/:id`, `/personalizados`, `/ingresar` y `/crear-cuenta`.
- **Con sesión**: `/rutinas/:id`, `/checkout/:subPackId` y `/cuenta`.
- **Cuenta**: `/cuenta`, `/cuenta/packs`, `/cuenta/compras`, `/cuenta/calendario`, `/cuenta/favoritos`, `/cuenta/historial`, `/cuenta/caminatas` y `/cuenta/checks`.
- **Administración**: `/admin`, `/admin/packs`, `/admin/contenido-gratis`, `/admin/compras`, `/admin/cupones`, `/admin/usuarios` y `/admin/personalizados`.
- **Asignación rápida de packs**: desde una solicitud aprobada/activa (`AdminPersonalizedPage`) o desde la ficha de una clienta (`AdminUsersPage`) se abre `AssignPackDialog`, que ofrece asignar un pack existente o crear/administrar el plan personalizado privado de esa clienta. El diálogo reutiliza `RoutineForm`/`RoutineList` (`frontend/src/components/admin/`) para cargar, editar, duplicar, habilitar/deshabilitar o borrar rutinas, y los packs personalizados se gestionan solo desde ahí (no en `AdminPacksPage`).
- **Calendario semanal**: `/cuenta/calendario` muestra una semana de lunes a domingo con navegación anterior/siguiente y el botón "Volver a hoy". Las rutinas activas de los packs de la clienta aparecen en "Rutinas sin ubicar"; se asignan a un día arrastrando desde el ícono de puntos o tocando la rutina y luego el botón del día. Se pueden mover entre días, quitar (botón × o soltando en la bandeja) y las rutinas de días pasados ofrecen "Mover a hoy". En móvil las celdas se apilan en una columna y los botones explícitos por día permiten ubicar sin depender del arrastre táctil.

`ProtectedRoute` conserva la ubicación de origen para volver después del login. `AdminRoute` exige rol administrador. La autorización real de videos, compras y datos siempre debe mantenerse también en el backend.

## Configuración y ejecución

Requisitos: Node.js 18+, npm y PostgreSQL 14+.

### Backend

Ejecutar desde `backend/`:

```bash
npm install
cp .env.example .env
npm run migrate
npm run dev
```

Variables principales: `PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN` y `CLIENT_URL`. La API usa por defecto el puerto `4000`.

Comandos adicionales:

```bash
npm start                 # Ejecución sin recarga automática
npm run migrate:status    # Estado de migraciones
npm run migrate:undo      # Revertir la última migración; revisar antes de usar
npm run seed              # SOLO desarrollo: borra y recrea los datos
```

### Frontend

Ejecutar desde `frontend/`:

```bash
npm install
cp .env.example .env
npm run dev
npm run build             # Compilación de producción en dist/
npm run preview           # Servir el build localmente
```

`VITE_API_URL` define la URL de la API. En desarrollo, Vite abre el puerto `5173` y proxya `/api` a `http://localhost:4000`. El pie de página muestra el link de Instagram y el número de WhatsApp configurados en `VITE_INSTAGRAM_URL` y `VITE_WHATSAPP_NUMBER` (si están vacíos, no se muestran).

## Convenciones y mantenimiento

- La interfaz, los nombres de rutas y gran parte del dominio están en español.
- Backend: CommonJS; frontend: módulos ES y componentes funcionales React.
- Los estilos usan Tailwind y las clases compartidas `.btn-primary`, `.btn-secondary`, `.card`, `.input`, `.label` y `.badge`.
- La identidad visual usa fondos `ink`, acentos `coral`, precios `gold`, éxitos `moss` y texto `cream`.
- Las asociaciones de Sequelize se centralizan en `backend/src/models/index.js`.
- Los cambios de esquema deben hacerse con migraciones, nunca habilitando `sequelize.sync()` en producción.
- El backend usa `asyncHandler` en las rutas y un manejador central que traduce errores de negocio (`err.status`), validación/unique de Sequelize y JSON inválido a 400/404/409 en lugar de 500.
- El entreno guiado (`WorkoutSession.jsx`) arranca con los ejercicios y series definidos en `routine.exercises` (los carga el admin en la rutina), los completa con el historial de la semana anterior sin pisar lo que la usuaria ya escribió, guarda borrador en `localStorage` (`karolgym_workout_${user.id}_${routine.id}`), permite eliminar series, inicia el descanso al completar una serie, avisa con sonido Web Audio + vibración al terminar, y muestra un resumen con volumen/comparaciones y comentario opcional antes de guardar. Si una rutina vieja no tiene ejercicios configurados, cae al historial previo o permite agregarlos a mano.
- La creación de rutinas en admin usa `frontend/src/components/admin/RoutineForm.jsx` (compartido entre `AdminPacksPage` y `AssignPackDialog`) con el catálogo de 20 ejercicios recomendados agrupados por categoría de `frontend/src/utils/exerciseCatalog.js`, filtros por categoría, ejercicios nuevos y ordenamiento por arrastre (ícono de puntos, también con flechas por teclado) con animación suave. El formulario permite elegir varios elementos/equipos, y nivel/objetivo/elementos se pueden quitar tocando el chip activo o el botón de borrar del valor personalizado. Ya no muestra duración, link de video general ni el bloque de opciones avanzadas (día, categorías y descripción); al editar se conservan esos valores previos. La lista de packs del admin se puede filtrar por búsqueda, estado (publicado/borrador) y nivel.
- La duración preferida de descanso se persiste por usuaria en `localStorage` (`karolgym_rest_seconds_${user.id}`).
- El calendario (`CalendarPage.jsx`) guarda las asignaciones en `scheduled_routines` mediante los endpoints `/api/cuenta/calendario`. Cada semana se consulta aparte; una rutina puede planificarse en semanas distintas, pero una sola vez por semana. `mover a hoy` actualiza la asignación existente y, si el día de hoy cae en otra semana, la vista salta a la semana actual. Las fechas se calculan en horario local del navegador y se envían como `YYYY-MM-DD`.
- Las transiciones suaves del entreno y de los checks usan clases `.animate-fade-in`, `.animate-slide-up`, `.animate-card-in` y `.animate-pop-in` definidas en `index.css`, respetando `prefers-reduced-motion`.
- Las fotos de los checks se preparan en `frontend/src/utils/image.js` (`prepareCheckPhoto` reduce a 1600 px y comprime en JPEG; `isMobileDevice` decide si mostrar cámara + galería o solo archivo). `ChecksPage.jsx` las previsualiza, las envía como `FormData` y carga las fotos ya guardadas con Axios como `blob` (para poder mandar el token) mediante `URL.createObjectURL`, por lo que las etiquetas `<img>` no pueden pedir directamente la URL protegida.
- No hay pruebas automatizadas, linting ni formateo configurados. Como verificación mínima, ejecutar `npm run build` en frontend y comprobar `/api/health` junto con el flujo manual afectado.

## Precauciones y funcionalidades pendientes

- Leer `backend/MIGRATIONS.md` antes de migrar. En una base Neon ya existente, la migración inicial debe marcarse como aplicada; en bases nuevas se ejecuta normalmente. `create-coupons` sí debe correr si falta la tabla `coupons`; la unicidad de `(subPackId, order)` requiere que no haya duplicados previos. La migración de ejercicios de rutina agrega `routines.exercises` con `[]` por defecto: las rutinas existentes deben completarse desde el panel de admin.
- `npm run seed` utiliza `sync({ force: true })` y **elimina todos los datos**. `npm run seed:users` agrega alumnas demo sin borrar.
- Mercado Pago y su webhook aún no están integrados; las transferencias dependen de revisión manual. El aviso de transferencia se registra con `transferSentAt` aunque no se adjunte comprobante.
- Videos, imágenes de catálogo y comprobantes se almacenan como URLs; no existe subida de esos archivos. La excepción son las fotos de los checks, que se suben con Multer (memoria) y se guardan como BYTEA en PostgreSQL.
- El calendario semanal asigna rutinas activas a fechas manualmente mediante `ScheduledRoutine`; no marca automáticamente rutinas como completadas ni las mueve solo si una fecha pasa.
- Las preferencias de notificaciones se guardan en el backend, pero no hay envío real de emails o push; la sección de recordatorios ya no se muestra en Mi espacio.
- Las métricas de caminatas se estiman desde el tiempo transcurrido; no hay medición GPS o de sensores.
- El aviso sonoro/vibración del descanso funciona con la pestaña activa; en segundo plano depende del navegador.
