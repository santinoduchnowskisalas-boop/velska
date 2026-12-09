# Velska en Railway

Este paquete contiene la aplicación completa: frontend React, servidor Express, panel privado, migraciones Drizzle/MySQL, Dockerfile y catálogo inicial.

## 1. Crear el proyecto

1. Creá un repositorio nuevo y vacío en GitHub, por ejemplo `velska`.
2. Descomprimí este paquete en tu computadora.
3. Subí el contenido descomprimido al repositorio. `package.json`, `Dockerfile` y `pnpm-lock.yaml` deben quedar en la raíz.
4. En Railway elegí **New Project → Deploy from GitHub Repo** y seleccioná el repositorio.
5. Agregá un servicio **MySQL** dentro del mismo proyecto.

## 2. Variables del servicio web

En el servicio web de Velska agregá estas variables:

- `DATABASE_URL`: usá la referencia a la URL MySQL que entrega el servicio MySQL de Railway. En Railway suele aparecer como `MYSQL_URL`; también podés copiar esa URL en `DATABASE_URL`.
- `VELSKA_ADMIN_PASSWORD`: contraseña privada para abrir el panel creador. Usá al menos 12 caracteres.
- `VELSKA_SESSION_SECRET`: una cadena aleatoria larga para firmar las sesiones. No la compartas.
- `NODE_ENV`: `production`.

Railway completa `PORT` automáticamente. No hace falta fijarlo manualmente.

## 3. Crear las tablas

Después de que Railway cree el servicio MySQL, abrí una shell del servicio web y ejecutá:

```bash
pnpm db:migrate
```

Luego hacé un redeploy del servicio web. Al abrir `/api/health` debe responder `{"status":"ok"}`. La primera visita al catálogo carga los 21 productos iniciales si la tabla está vacía.

## 4. Dominio

En Railway abrí el servicio web, entrá en **Settings → Networking** y elegí **Generate Domain**. También podés conectar un dominio propio desde esa sección.

## 5. Panel privado

Abrí la tienda publicada y tocá **Panel creador**. Usá la contraseña definida en `VELSKA_ADMIN_PASSWORD`. Desde ahí podés agregar, editar, ocultar o eliminar productos, cambiar precios, stock, etiquetas y fotos.

Las imágenes nuevas se comprimen en el navegador antes de subirlas. Si Railway no tiene un almacenamiento de objetos configurado, se guardan como datos asociados al producto; para un catálogo pequeño funciona, aunque más adelante conviene conectar un bucket externo.

## Importante

No subas archivos `.env` ni pegues contraseñas en GitHub. Este paquete no contiene credenciales privadas. Railway puede dormir servicios gratuitos cuando no reciben visitas, por lo que la primera carga después de un tiempo sin uso puede tardar unos segundos.
