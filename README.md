# Liceo Laprida

Sitio de Red Cima y del Liceo Profesional Laprida (San Juan): catálogo de cursos, inscripción con pago por Mercado Pago y panel de administración.

| App        | Stack                                                                  | Puerto |
| ---------- | ---------------------------------------------------------------------- | ------ |
| `apps/web` | Next.js 16 (App Router, standalone)                                    | 3000   |
| `apps/api` | NestJS 12 sobre Fastify, Prisma 7 + MySQL, BullMQ + Redis, Better Auth | 4000   |

La web reescribe `/api/*` hacia la API, así el navegador habla con un solo dominio (cookies de sesión y webhook de Mercado Pago incluidos). En producción las dos corren en el mismo contenedor y la API no se expone.

## Desarrollo local

Requisitos: Node 24, MySQL 8 y Redis 7 (las colas de pagos y de alta en la plataforma lo necesitan).

```bash
npm install
npm run db:migrate -w api        # aplica las migraciones
npm run db:seed -w api           # carga contenido, cursos y fichas de ejemplo
npm run admin:create -w api -- correo@dominio una-clave-larga "Nombre"
# Si el correo ya existe, le cambia la clave (sirve para recuperar el acceso).
npm run uploads:prune -w api        # lista las fotos huérfanas (>24 h); con -- --apply las borra
npm run dev                      # API (:4000/api/health) y web (:3000) juntos
# o por separado: npm run dev:api / npm run dev:web
```

`.env` en la raíz del repo (lo leen las dos apps; un `.env` dentro de `apps/api` o `apps/web` también se carga, pero el de la raíz tiene prioridad):

```
DATABASE_URL=mysql://usuario:clave@localhost:3306/laprida
BETTER_AUTH_SECRET=      # string aleatorio de 32+ caracteres
REDIS_URL=redis://localhost:6379
PUBLIC_SITE_URL=http://localhost:3000
UPLOADS_DIR=./uploads
MP_ACCESS_TOKEN=         # credencial de prueba de Mercado Pago
MP_WEBHOOK_SECRET=       # clave secreta de webhooks de la app de Mercado Pago
API_INTERNAL_URL=http://localhost:4000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SITE_BRAND=  # laprida | cima | vacío = sitio combinado
ADMIN_TEMP_PASSWORD=     # clave compartida temporal del panel; vacía = correo + contraseña
```

Tests: `npm test -w api` (unitarios), `npm test -w web` (filtro por marca) y `npm run test:e2e -w api` (necesita Redis).

## Dos sitios, un código

El mismo código se despliega dos veces, una por marca, y cada servicio usa su propio `NEXT_PUBLIC_SITE_BRAND`:

- `laprida`: solo los cursos y las áreas presenciales, la historia de la institución y la sede.
- `cima`: solo los cursos y las áreas híbridos y virtuales, sin sede ni historia del liceo.

Cada servicio corre su propia API y su propio panel (el panel muestra todo), con su `PUBLIC_SITE_URL` y `NEXT_PUBLIC_SITE_URL`: así el login y la vuelta de Mercado Pago apuntan al dominio correcto. Lo que comparten:

- la misma `DATABASE_URL` y el mismo `REDIS_URL` (las dos APIs toman trabajos de las mismas colas);
- las mismas `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET`, porque un pago iniciado en un sitio puede procesarlo la API del otro;
- el mismo bind mount de fotos (misma carpeta del host en los dos servicios), o una foto subida desde un panel no se ve en el otro sitio;
- un solo webhook de Mercado Pago, apuntando a cualquiera de los dos dominios: los dos escriben en la misma base.

**Contenido por sitio.** En el panel, _Contenido_ tiene un selector de sitio para Portada, Aprender haciendo, Reseñas, Ofertas, Sede y contacto y Marca: cada sitio guarda su versión en `SiteContent` con la clave `laprida:<sección>` o `cima:<sección>`. Mientras un sitio no guardó la suya, muestra la fila compartida `<sección>` (el contenido de antes de separar), así que no hubo que migrar datos. La institución, las áreas y los textos del catálogo siguen siendo una sola versión; los cursos se reparten por modalidad. La API lo expone con `?marca=laprida|cima` en `GET /api/site` y en `PUT /api/admin/content/:key` (y su `/restore`).

La web cachea el contenido 5 minutos. Un cambio guardado en el panel se ve al instante en el mismo sitio (la API avisa a su web con `REVALIDATE_SECRET`) y en el sitio de la otra marca en hasta 5 minutos. Un curso que se ofrece en varias modalidades aparece en cada sitio solo con las suyas. `NEXT_PUBLIC_SITE_BRAND` se resuelve en el build: cambiarla exige un rebuild.

## Clave temporal del panel

Con `ADMIN_TEMP_PASSWORD` cargada, `/admin/login` pide solo esa clave y abre sesión como la cuenta de administración más antigua. Las contraseñas guardadas no se tocan y la ruta tiene un límite de 5 intentos por minuto. Para volver al ingreso con correo y contraseña, vaciar la variable y reiniciar.

## Deploy en Dokploy

Un solo servicio con Railpack (`railpack.json` en la raíz). `scripts/arrancar.sh` levanta los dos procesos en el mismo contenedor: la API en el puerto 4000 y la web standalone en `PORT` (3000 por defecto). Si cualquiera de los dos se cae, corta el otro y el contenedor se baja para que Dokploy lo reinicie.

- Railpack 0.39 o superior. La imagen lleva solo Node, el standalone de la web y la API empaquetada con esbuild en `apps/api/dist/bundle` (`apps/api/scripts/empaquetar.mjs`): ni `node_modules` de la raíz ni el código. `RAILPACK_PRUNE_DEPS` no cambia nada.
- Tope de heap de los dos procesos en `NODE_OPTIONS` de `deploy.variables` del `railpack.json` (no en el Environment del servicio, que llega también al build). Memory Limit: 1 GB.
- Puerto del dominio: el de la web (3000). La API no se expone; la web la alcanza por `127.0.0.1:4000`.
- Bind mount de fotos en `/srv/uploads/liceo-laprida`, con `UPLOADS_DIR` igual al Mount Path.
- Las migraciones no corren al arrancar: la imagen no lleva el CLI de Prisma. Antes de desplegar una versión con migraciones nuevas, aplicarlas desde la máquina de desarrollo por el túnel SSH: `npx prisma migrate deploy` en `apps/api` con la `DATABASE_URL` de producción.

En el VPS no hay `.env`: todo va en la pestaña Environment del servicio.

| Variable                               | Valor                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`                         | usuario propio de la base, con permisos solo sobre ella                   |
| `DATABASE_POOL_MAX`                    | `5` (sumar con las demás apps de la instancia)                            |
| `REDIS_URL`                            | instancia con `maxmemory-policy noeviction`                               |
| `BETTER_AUTH_SECRET`                   | aleatorio, distinto por entorno                                           |
| `PUBLIC_SITE_URL`                      | `https://dominio-del-sitio`                                               |
| `NEXT_PUBLIC_SITE_URL`                 | `https://dominio-del-sitio` (se usa en el build: cambiarla exige rebuild) |
| `UPLOADS_DIR`                          | igual al Mount Path del bind mount                                        |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | credenciales de producción de Mercado Pago                                |
| `NODE_ENV`                             | `production`                                                              |
| `NEXT_PUBLIC_SITE_BRAND`               | `laprida` o `cima` según el servicio (build de la web; la API también la lee) |
| `ADMIN_TEMP_PASSWORD`                  | clave temporal del panel; vacía en cuanto haya cuentas propias            |
| `REVALIDATE_SECRET`                    | valor largo y aleatorio en hexadecimal (`openssl rand -hex 32`), igual para la web y la API del mismo contenedor; sin ella el sitio funciona y se actualiza en hasta 5 minutos |

## Primer deploy

1. Crear la base y el usuario en la instancia MySQL compartida.
2. Crear el servicio, cargar las variables y el bind mount, y desplegar.
3. Aplicar las migraciones por el túnel (`npx prisma migrate deploy` en `apps/api`), y en la terminal del contenedor: `node apps/api/dist/bundle/seed.mjs` y `node apps/api/dist/bundle/create-admin.mjs correo clave Nombre`.
4. En Mercado Pago, _Tus integraciones → Webhooks_: URL `https://dominio/api/webhooks/mercadopago`, evento **Order (Mercado Pago)**; copiar la clave secreta a `MP_WEBHOOK_SECRET` y probar con "Simular notificación".

## Plataforma educativa

Cuando un pago se aprueba, la API encola el alta del alumno en la plataforma educativa. Mientras la plataforma no tenga API, el adaptador `PendingEducationPlatform` deja la ficha en "Plataforma: Pendiente" y el equipo da el alta a mano desde el panel (Alumnos → filtro "Esperan el alta"). Para conectar la API real: implementar `EducationPlatform` (`apps/api/src/platform/education-platform.ts`) y registrarla en `platform.module.ts` en lugar del adaptador pendiente.
