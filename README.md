# NIN30N1 — Club Nocturno (PWA estática)

PWA en HTML, CSS y JavaScript puro (sin frameworks), lista para copiar en tu
proyecto `mi-pwa-utna`. Menú **solo de bebidas**, cuentas por persona,
cobro en efectivo o tarjeta y corte de venta del admin. Sin login: la puede
usar cualquiera. Todo en español, precios en MXN, diseño negro + dorado.

## Qué trae

| Vista | Qué hace |
|---|---|
| **Menú** | Solo bebidas: 26 en el catálogo inicial (Botellas, Coctelería, Cervezas, Shots, Destilados) con precio en MXN. Filtro por categoría. Botón "+ Agregar" a la cuenta activa, con el total corriendo en vivo. |
| **Cuentas** | Se abre una cuenta por persona (nombre + mesa). Se agregan/quitan bebidas con cantidad. Cada persona paga **solo lo suyo** en efectivo o tarjeta; la cuenta queda pagada con método y hora. |
| **Corte** | Total vendido del turno, cobrado vs. pendiente, total por efectivo/tarjeta, total por bebida y desglose por mesa (ej. "Mesa 5: 3 bebidas = $540"). "Cerrar corte" lo registra con fecha y hora, abre un turno nuevo y deja historial de cortes anteriores con su detalle. |
| **Admin** | Agregar, editar, activar/desactivar y eliminar bebidas; estado de conexión y sincronización; restablecer datos de demostración. |

**PWA real:** `manifest.json` instalable, Service Worker (`sw.js`) con caché
del app shell, pantalla de carga y aviso sin conexión.
**Offline-first:** todo se guarda en `localStorage` y se sincroniza a
Supabase al volver la red. Sin configurar Supabase funciona en modo demo
local (los datos se quedan en ese dispositivo).

## Cómo meterlo en tu proyecto `mi-pwa-utna`

Tu proyecto ya tiene la misma estructura, así que solo copia y reemplaza
estos archivos en tu carpeta `mi-pwa-utna` (VS Code):

| Archivo de este paquete | Destino en tu proyecto |
|---|---|
| `index.html` | `index.html` (reemplaza el actual) |
| `css/styles.css` | `css/styles.css` (reemplaza el actual) |
| `js/app.js` | `js/app.js` (reemplaza el actual) |
| `js/db.js` | `js/db.js` (reemplaza el actual) |
| `js/config.js` | `js/config.js` (nuevo — **llénalo con tus datos, ver abajo**) |
| `manifest.json` | `manifest.json` (reemplaza el actual) |
| `sw.js` | `sw.js` (reemplaza el actual) |
| `icons/icon-192.png` | `icons/icon-192.png` (reemplaza el actual) |
| `icons/icon-512.png` | `icons/icon-512.png` (reemplaza el actual) |
| `supabase/schema.sql` | No va en el proyecto: se ejecuta en Supabase (ver abajo) |
| `vercel.json` | `vercel.json` (nuevo, en la raíz del proyecto) |
| `package.json` | Solo si tu proyecto no tiene uno: te permite correr `npm start` |

> Si tu `index.html` actual tiene otras cosas que quieres conservar (por
> ejemplo Bootstrap), ten en cuenta que este `index.html` trae su propio
> CSS (`css/styles.css`) y no necesita Bootstrap.

## Conectar Supabase (base de datos en la nube)

1. Entra a https://supabase.com y abre tu proyecto (o crea uno nuevo).
2. Abre **SQL Editor > New query**, pega todo el contenido de
   `supabase/schema.sql` y pulsa **Run**. Eso crea las tablas
   `drinks`, `accounts`, `account_items`, `payments` y `cortes`, con
   permisos abiertos (proyecto escolar sin login) y el catálogo inicial
   de 26 bebidas.
3. Ve a **Settings > API** y copia la **Project URL** y la **anon public**
   key.
4. Abre `js/config.js` en tu proyecto y pégalas:
   ```js
   window.NIN30N1_CONFIG = {
     SUPABASE_URL: "https://tu-proyecto.supabase.co",
     SUPABASE_ANON_KEY: "tu-anon-key"
   };
   ```
   **Nunca** pegues ahí la `service_role` key (esa es secreta).
5. Recarga la app: la primera vez sube el catálogo a Supabase y a partir
   de ahí los datos se comparten entre dispositivos.

Sin estos dos valores la app sigue funcionando en modo demo local.

## Probarlo en tu computadora

```bash
cd mi-pwa-utna
npm start
# abre http://localhost:3000
```

También puedes usar la extensión **Live Server** de VS Code (clic derecho
en `index.html` > Open with Live Server). Nota: el Service Worker solo se
registra cuando la página se sirve por HTTP(S), no abriendo el archivo
directamente con doble clic.

## Publicarlo en Vercel (URL pública con HTTPS)

Opción A — desde la carpeta (la más rápida):

```bash
npx vercel
```

Sigue el asistente (elige el proyecto o crea uno nuevo) y listo: te da la
URL pública `https://...vercel.app`.

Opción B — desde GitHub:

1. Sube tu carpeta `mi-pwa-utna` a un repositorio de GitHub.
2. En https://vercel.com pulsa **Add New > Project** e importa ese repo.
3. Framework Preset: **Other**. No hay variables de entorno que
   configurar (la config de Supabase ya vive en `js/config.js`).
4. **Deploy** y copia la URL pública.

Esa URL es el entregable 1 del profesor; el enlace al repo de GitHub es
el entregable 2.

## Estructura de archivos

```text
mi-pwa-utna/
├── index.html            # Shell de la app (4 vistas + navegación inferior)
├── css/styles.css        # Todo el diseño (negro + dorado, mobile-first)
├── js/
│   ├── config.js         # URL y anon key de Supabase (llenar a mano)
│   ├── db.js             # Cliente Supabase + lectura/escritura en la nube
│   └── app.js            # Lógica: menú, cuentas, cobro, corte, admin
├── manifest.json         # Instalable como PWA
├── sw.js                 # Service Worker (caché offline-first)
├── icons/icon-192.png    # Ícono 192×192
├── icons/icon-512.png    # Ícono 512×512
├── vercel.json           # Config de despliegue estático en Vercel
├── package.json          # Scripts para servir en local (npm start)
└── supabase/schema.sql   # Tablas + catálogo inicial (se ejecuta en Supabase)
```

## Pruebas sugeridas (para la rúbrica)

- **Funcionalidad:** abre una cuenta, agrega 3 bebidas, cobra en efectivo
  y verifica el corte (total, por método, por bebida y por mesa).
- **Offline:** apaga el Wi-Fi, agrega consumo, vuelve a conectar y
  confirma que se sincroniza (Admin muestra "Sincronizado con Supabase").
- **Instalación:** en Chrome (móvil o escritorio) usa "Instalar app" o
  "Agregar a pantalla de inicio".
- **Compatibilidad:** pruébalo en el celular y en la computadora con la
  misma URL de Vercel.
"# PWA-yeivy" 
"# PWA-yeivy" 
