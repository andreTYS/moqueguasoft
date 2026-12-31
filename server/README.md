# Moquegua Soft — sitio web + mini ERP/CMS

Aplicación Node.js (Express + EJS + SQLite) que sirve:

- El sitio público de Moquegua Soft (inicio, nosotros, servicios, proyectos, equipo, testimonios, blog, contacto).
- Un panel de administración en `/admin` con:
  - **CMS**: edita datos generales, textos, carrusel, servicios, portafolio, equipo, testimonios y blog — sin tocar código.
  - **Mini ERP**: clientes, proyectos, cotizaciones, ingresos, gastos, suscripciones recurrentes, leads y facturación simple (comprobantes en PDF), con exportación a CSV.

Todo el contenido del sitio público y del ERP vive en una base de datos SQLite (un solo archivo), editable desde el panel.

## 1. Requisitos

- **Con Docker** (recomendado si ya tienes Docker + Traefik en tu VPS): solo Docker y Docker Compose.
- **Sin Docker**: Node.js 18+, y opcionalmente Nginx + PM2 (ver sección 3).

## 2. Despliegue con Docker + Traefik

El repo trae `server/Dockerfile` y `docker-compose.yml` (en la raíz) listos para un VPS que ya tenga **Traefik** corriendo como proxy inverso en una red de Docker.

```bash
# 1. Clona el repo en tu VPS
git clone https://github.com/andreTYS/moqueguasoft.git
cd moqueguasoft

# 2. Variables de entorno (sólo la clave de sesión)
cp .env.example .env
SECRET=$(docker run --rm node:20-bookworm-slim node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
sed -i "s/cambia-esto-por-una-clave-larga-y-aleatoria/$SECRET/" .env

# 3. Ajusta docker-compose.yml antes de levantarlo:
#    - El nombre de la red "traefik" (debe ser la red externa donde corre tu Traefik).
#    - El nombre del certresolver en las labels (ej. "letsencrypt"), según tu Traefik.
#    - El dominio en la regla Host(...).

# 4. Construye la imagen
docker compose build

# 5. Crea el usuario administrador del panel (una sola vez)
docker compose run --rm \
  -e ADMIN_NAME="Tu Nombre" -e ADMIN_EMAIL="administracion@moqueguasoft.com" -e ADMIN_PASSWORD="una-clave-segura-tuya" \
  app npm run setup

# 6. Levanta el contenedor
docker compose up -d
```

La base de datos, las sesiones y las imágenes subidas desde el CMS quedan en los volúmenes nombrados `moqueguasoft_data` y `moqueguasoft_uploads` (persisten aunque reconstruyas la imagen).

Comandos útiles:

```bash
docker compose logs -f app       # ver logs en vivo
docker compose restart app       # reiniciar
docker compose build && docker compose up -d   # reconstruir tras un git pull
```

### Respaldo de datos (Docker)

```bash
# Base de datos
docker run --rm -v moqueguasoft_data:/data -v "$PWD":/backup alpine \
  cp /data/moqueguasoft.db /backup/moqueguasoft-$(date +%F).db

# Imágenes subidas desde el CMS
docker run --rm -v moqueguasoft_uploads:/data -v "$PWD":/backup alpine \
  tar czf /backup/uploads-$(date +%F).tar.gz -C /data .
```

## 3. Despliegue sin Docker (Node + PM2 + Nginx)

Si prefieres no usar Docker:

```bash
# 1. Clona el repo y entra a server/
git clone https://github.com/andreTYS/moqueguasoft.git
cd moqueguasoft/server

# 2. Instala dependencias de producción
npm install --omit=dev

# 3. Crea el archivo de configuración
cp .env.example .env
nano .env
#   - Cambia SESSION_SECRET por una clave aleatoria larga:
#     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
#   - Ajusta PORT si es necesario (por defecto 3000)

# 4. Inicializa la base de datos y crea tu usuario administrador
ADMIN_NAME="Tu Nombre" ADMIN_EMAIL="tu@correo.com" ADMIN_PASSWORD="una-clave-segura" npm run setup
#   (o ejecuta "npm run setup" sin variables para hacerlo de forma interactiva)

# 5. Prueba que arranca correctamente
npm start
#   Visita http://IP_DEL_VPS:3000 y http://IP_DEL_VPS:3000/admin
#   Detén la prueba con Ctrl+C antes de continuar
```

### Mantener el proceso vivo con PM2

```bash
cd /var/www/moqueguasoft/server
pm2 start src/app.js --name moqueguasoft
pm2 save
pm2 startup   # sigue las instrucciones que imprime para que arranque solo al reiniciar el VPS
```

```bash
pm2 logs moqueguasoft      # ver logs en vivo
pm2 restart moqueguasoft   # reiniciar tras un cambio
pm2 status                 # ver estado
```

Si prefieres **systemd** en vez de PM2, crea `/etc/systemd/system/moqueguasoft.service`:

```ini
[Unit]
Description=Moquegua Soft (sitio + ERP/CMS)
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/moqueguasoft/server
ExecStart=/usr/bin/node src/app.js
Restart=always
EnvironmentFile=/var/www/moqueguasoft/server/.env

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now moqueguasoft
```

### Nginx como proxy inverso (para usar el dominio moqueguasoft.com)

Crea `/etc/nginx/sites-available/moqueguasoft.com`:

```nginx
server {
    listen 80;
    server_name moqueguasoft.com www.moqueguasoft.com;

    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/moqueguasoft.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

HTTPS con Certbot:

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d moqueguasoft.com -d www.moqueguasoft.com
```

### Respaldo de la base de datos (sin Docker)

```bash
mkdir -p /var/backups/moqueguasoft
cp /var/www/moqueguasoft/server/data/moqueguasoft.db \
   /var/backups/moqueguasoft/moqueguasoft-$(date +%F).db
```

Agrega esa línea a `crontab -e` para que corra todas las noches, por ejemplo:

```
0 3 * * * cp /var/www/moqueguasoft/server/data/moqueguasoft.db /var/backups/moqueguasoft/moqueguasoft-$(date +\%F).db
```

También conviene respaldar `server/public/uploads/` (las imágenes subidas desde el CMS).

## 4. Actualizar el sitio tras un cambio de código

**Con Docker:** `git pull && docker compose build && docker compose up -d`

**Sin Docker:**
```bash
cd /var/www/moqueguasoft
git pull origin main
cd server
npm install --omit=dev          # sólo si cambiaron las dependencias
pm2 restart moqueguasoft        # o: sudo systemctl restart moqueguasoft
```

Los cambios hechos **desde el panel de administración** (textos, imágenes, clientes, ingresos, etc.) viven en la base de datos y **no se pierden** al actualizar el código — solo respáldala antes de cambios grandes (ver secciones de respaldo arriba).

## 5. Estructura del proyecto

```
docker-compose.yml       # despliegue con Docker + Traefik
server/
  Dockerfile
  src/
    app.js              # punto de entrada (Express)
    db.js                # esquema SQLite (se crea solo al arrancar)
    seed.js               # contenido inicial del sitio (sólo si las tablas están vacías)
    lib/                   # helpers (contenido del sitio, PDF, CSV)
    middleware/             # auth, CSRF, subida de archivos
    routes/
      public.js             # rutas del sitio público
      admin/                 # rutas del panel: auth, dashboard, cms, clientes, proyectos,
                              # cotizaciones, ingresos, gastos, suscripciones, leads,
                              # facturas, mensajes
    views/
      public/                 # plantillas EJS del sitio público
      admin/                   # plantillas EJS del panel administrativo
  public/                       # CSS, JS, librerías e imágenes servidas tal cual
  scripts/setup.js               # inicializa BD + crea/actualiza el usuario admin
  data/                            # base de datos SQLite (no se versiona en git)
```

## 6. Notas de seguridad

- Cambia la contraseña por defecto y usa una `SESSION_SECRET` distinta en cada entorno.
- El panel `/admin` no tiene registro público: los usuarios sólo se crean con `npm run setup`.
- Las subidas de imágenes se limitan a 5 MB y a extensiones de imagen conocidas.
- En producción, la app debe estar detrás de un proxy con HTTPS (Traefik o Nginx) — nunca expongas el puerto 3000 directamente a internet.
