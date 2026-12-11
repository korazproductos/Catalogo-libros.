# Koräz · catálogo de mandalas de Carl Otto

Web estática (HTML, CSS y JavaScript sin frameworks ni herramientas de compilación) para publicar en GitHub Pages con el dominio `www.korazproducts.com`.

## Estructura del repositorio

```
/
├── index.html              Página principal (incluye el mandala animado de la portada)
├── 404.html                Página de error para direcciones que no existen
├── styles.css              Estilos de toda la web
├── app.js                  Lógica: catálogo, filtros, idioma y ficha de cada libro
├── data/
│   ├── catalog.js          DATOS: colecciones, libros, portadas y enlaces de Amazon
│   └── i18n.js             TEXTOS de la interfaz en cada idioma
├── assets/
│   ├── covers/
│   │   ├── detallados/es/  vol-01-360.webp, vol-01-720.webp … vol-09-720.webp
│   │   ├── detallados/en/
│   │   ├── relajantes/es/
│   │   ├── relajantes/en/
│   │   ├── ninos/es/
│   │   └── ninos/en/
│   ├── fonts/              Cardo y Poppins (licencia SIL OFL incluida)
│   └── img/                logo de Koräz (banner), favicon, icono para móviles e imagen para redes
├── CNAME                   Dominio personalizado (www.korazproducts.com)
├── .nojekyll               Indica a GitHub Pages que publique los archivos tal cual
├── robots.txt
└── sitemap.xml
```

Ya están incluidas las 54 portadas (27 libros en español e inglés), en dos tamaños cada una.

## 1. Probar en tu ordenador

La web funciona sin servidor, pero lo más fiel es probarla con uno local:

```bash
cd carpeta-de-la-web
python3 -m http.server 8000
```

Abre `http://localhost:8000` en el navegador. Comprueba:

- Que se ven las 27 portadas y los filtros Todos / Detallados / Relajantes / Para niños.
- Que el botón ES / EN cambia todos los textos y las portadas, y que al recargar recuerda el idioma.
- Que «Ver detalles» abre la ficha y se cierra con la X, con la tecla Esc o tocando fuera.
- En las herramientas de desarrollador (F12 > Consola) no debe aparecer ningún error en rojo.

## 2. Subir a GitHub

1. Entra en github.com y crea un repositorio nuevo (por ejemplo `korazproducts-web`), público.
2. Pulsa **Add file > Upload files** y arrastra **el contenido** de la carpeta (no la carpeta en sí), con las subcarpetas `data` y `assets`.
3. Revisa que `.nojekyll` se haya subido: algunos sistemas ocultan los archivos que empiezan por punto. Si no aparece, créalo con **Add file > Create new file**, nómbralo `.nojekyll` y guárdalo vacío.
4. Pulsa **Commit changes**.

Con Git desde la terminal:

```bash
git init
git add .
git commit -m "Primera versión del catálogo"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/korazproducts-web.git
git push -u origin main
```

## 3. Activar GitHub Pages

1. En el repositorio: **Settings > Pages**.
2. En **Build and deployment**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`. Guarda.
3. En un par de minutos la web estará en `https://TU-USUARIO.github.io/korazproducts-web/`.

## 4. Conectar el dominio www.korazproducts.com

1. **Primero en GitHub**: en **Settings > Pages > Custom domain** escribe `www.korazproducts.com` y guarda. (El archivo `CNAME` ya lo trae.)
2. **Después, en tu proveedor de dominio (DNS)**:
   - Registro `CNAME`: nombre `www`, valor `TU-USUARIO.github.io`
   - Para que `korazproducts.com` (sin www) también funcione, cuatro registros `A` con nombre `@`:
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
3. Recomendado: verifica el dominio en **tu perfil de GitHub > Settings > Pages > Add a domain** (te pedirá un registro TXT). Así nadie más puede usarlo en GitHub.
4. Cuando el certificado esté listo, marca **Enforce HTTPS** en Settings > Pages.
5. Los cambios de DNS pueden tardar hasta 24 horas. Comprueba que `https://www.korazproducts.com` carga y que el candado del navegador aparece.

## 5. Mantener el catálogo

Todo lo que cambia con frecuencia está en `data/catalog.js`. No hace falta tocar `app.js` ni `index.html`.

**Poner los enlaces de Amazon** cuando publiques cada libro: busca el libro en el archivo y rellena `stores`:

```js
"stores": {
  "es": "https://www.amazon.es/dp/B0XXXXXXXX",
  "com": "https://www.amazon.com/dp/B0XXXXXXXX",
  "com.mx": "",
  ...
}
```

- Si todos están vacíos, el libro muestra «Próximamente en Amazon».
- El botón principal elige la tienda según el idioma (español: Amazon.es, luego .com.mx y .com; inglés: Amazon.com, luego .co.uk, .ca y .com.au). La ficha del libro muestra todas.
- Solo se aceptan enlaces `https://` de Amazon (`amazon.*`, `amzn.to`, `amzn.eu`). Cualquier otro se ignora y aparece un aviso en la consola.

**Añadir un libro**: copia un bloque `{ "id": ... }` dentro de `books`, cambia `id` (único), `volume`, `title`, `description` y `cover`. Sube sus portadas con los nombres `vol-10-360.webp` y `vol-10-720.webp` (360 y 720 píxeles de ancho, proporción 8,5 × 11).

**Añadir una colección**: copia un bloque completo de `collections` con un `id` nuevo (minúsculas, números y guiones), su `level` (1 = sencillo, 3 = muy detallado) y sus textos. Aparecerá sola en los filtros.

**Añadir un idioma**: sigue las instrucciones al principio de `data/i18n.js`. Los textos que falten en un idioma se muestran en español.

**Correo de contacto para negocios**: escribe tu correo en `"contactEmail"` (en `site`, al principio de `catalog.js`) y aparecerá un botón en la sección «Para negocios». Vacío, no se muestra nada.

**Cambiar el logo del banner**: sustituye `assets/img/koraz-logo.webp` por la nueva versión con el mismo nombre (mejor con fondo transparente y al menos 600 píxeles de ancho). Si cambian sus proporciones, actualiza `width` y `height` de la etiqueta `<img>` del banner en `index.html`.

**Enlazar una colección directamente** (por ejemplo, desde un QR): `https://www.korazproducts.com/?c=ninos`. También funciona `?lang=en` para abrir en inglés.

## 6. Seguridad

GitHub Pages no permite configurar cabeceras HTTP, así que la política de seguridad va en una etiqueta `<meta>` al principio de `index.html`:

```
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self';
base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests;
require-trusted-types-for 'script'; trusted-types 'none'
```

Qué hace:

- Solo se ejecutan scripts, estilos, imágenes y fuentes de tu propio dominio. Nada de terceros, ni scripts en línea, ni `eval`.
- `require-trusted-types-for 'script'` hace que el navegador bloquee cualquier intento de inyectar HTML con `innerHTML` (en Chrome y Edge). El código de la web no lo usa: todo el texto se escribe con `textContent`.
- `base-uri 'none'`, `form-action 'none'` y `object-src 'none'` cierran vías clásicas de inyección.

Reglas que sigue `app.js`:

- Los enlaces de tienda se validan con `new URL()`: solo `https:`, sin usuario, contraseña ni puerto, y solo dominios de Amazon. `javascript:`, `data:` y `http:` se descartan.
- Las rutas de portadas solo pueden apuntar a `assets/`.
- Todo enlace que abre pestaña nueva lleva `rel="noopener noreferrer"`.
- El idioma guardado en `localStorage` se valida contra la lista de idiomas, y los errores de almacenamiento (modo privado) se ignoran sin romper la web.
- No hay claves, tokens ni llamadas a servicios externos. No añadas ninguno al código: todo lo que está en el repositorio es público.

Límites de la etiqueta `<meta>`: no admite `frame-ancestors` (protección contra incrustar la web en otra página) ni cabeceras como `Strict-Transport-Security`. Si algún día los necesitas, pon la web detrás de un servicio como Cloudflare, que permite añadir cabeceras.

**Si añades algo nuevo** (por ejemplo, un script de estadísticas), tendrás que añadir su dominio a la política. Hazlo solo con servicios de confianza y actualiza esta guía.

## 7. Licencias

- Portadas, textos y diseños: © 2026 Carl Otto. Todos los derechos reservados.
- Fuentes Cardo y Poppins: SIL Open Font License 1.1 (ver `assets/fonts/OFL-*.txt`).
- Amazon y el logotipo de Amazon son marcas comerciales de Amazon.com, Inc. o de sus filiales.
