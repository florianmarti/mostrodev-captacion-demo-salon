# Mostrodev Captación — Demo salón y barbería

Demo de captación de citas para salones de belleza y barberías: una persona pide su cita desde el celular y el pedido queda registrado como *lead* en un panel.
Desde el panel el negocio responde por WhatsApp con un toque, da seguimiento por estado (Nuevo → Convertido) y ve los pedidos que llevan más de 24 h sin respuesta.
Sirve para mostrar en 2 minutos cómo se deja de perder clientes por mensajes sueltos en WhatsApp o Instagram. Negocio y datos 100 % ficticios.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `index.html` | Vista pública y panel Admin (el panel se abre con `#admin` o con `/admin` en Netlify) |
| `styles.css` | Todos los estilos (móvil primero) |
| `app.js` | Formulario, localStorage, panel, filtros, CSV y alertas |
| `config.js` | **Lo único que se edita por cliente** |
| `netlify.toml` | Publica la carpeta tal cual, sin build. Redirige `/admin` al panel |

Sin frameworks, sin npm, sin build, sin backend. Los datos viven en el `localStorage` del navegador (clave `mostrodev_captacion_leads_v1`).

## Correr en local

Opción rápida: abrir `index.html` con doble clic en el navegador.

Opción recomendada (servidor simple, desde la carpeta del proyecto):

```bash
python3 -m http.server 8080
```

Y abrir http://localhost:8080 (panel: http://localhost:8080/#admin).

## Desplegar en Netlify

**Opción A — conectar el repo de GitHub**
1. En Netlify: *Add new site → Import an existing project → GitHub* y elegir este repositorio.
2. Build command: vacío. Publish directory: `.`
3. *Deploy*. Cada `git push` a `main` vuelve a publicar.

**Opción B — arrastrar la carpeta**
1. Entrar a https://app.netlify.com/drop
2. Arrastrar la carpeta del proyecto. Listo.

**Opción C — CLI**
```bash
npx netlify-cli deploy --prod --dir .
```

`netlify.toml` ya trae `publish = "."` y ningún comando de build, así que el despliegue no puede fallar por compilación.

## Personalizar para un cliente nuevo en 15 minutos (solo `config.js`)

1. Copiar el repo (o duplicar la carpeta) con el nombre del cliente.
2. Abrir `config.js` y cambiar:
   - `NOMBRE_NEGOCIO`: nombre comercial.
   - `WHATSAPP_NUMERO`: WhatsApp del negocio en formato internacional sin espacios ni símbolos. México = `52` + 10 dígitos, ej. `525512345678`.
   - `ZONA` y `HORARIO`.
   - `SERVICIOS`: lista de `{ nombre, precio }` (precio como número, sin `$`).
   - `MENSAJE_WHATSAPP`, `MENSAJE_WHATSAPP_GENERICO` y `MENSAJE_CONFIRMACION` si se quiere otro tono. Variables: `{negocio} {nombre} {servicio} {fecha} {hora} {mensaje}`.
   - `ES_DEMO`: `false` para ocultar las etiquetas "Demo — datos de ejemplo".
3. Abrir el sitio en local y probar: pedir una cita, entrar a Admin, tocar WhatsApp y comprobar que abre el número del cliente.
4. Publicar en Netlify (opción A, B o C).
5. En el panel, *Restablecer demo* carga 8 leads de ejemplo usando los servicios del cliente; para empezar con el panel limpio se pueden borrar los datos del sitio en el navegador.

No hay que tocar `index.html`, `styles.css` ni `app.js`.

## Propuestas personalizadas por negocio (`clientes/`)

Además de la demo general, el mismo sitio sirve una **propuesta con el nombre de cada negocio**, para enviarle el enlace directamente:

```
https://mostrodev-captacion-demo-salon.netlify.app/pancracio-barber-shop
https://mostrodev-captacion-demo-salon.netlify.app/barbajanes
https://mostrodev-captacion-demo-salon.netlify.app/the-beauty-house
```

En modo propuesta la página:
- saluda al negocio por su nombre y explica la prueba;
- muestra una **guía de 3 pasos** abajo (pedir cita → ver el panel → responder y marcar Convertido);
- abre el panel **sin contraseña** (botón "Mi panel");
- muestra "Precio a consultar" cuando el negocio no publica precios;
- avisa al pie que es una propuesta de Mostrodev y no su sitio oficial;
- guarda los datos de cada negocio por separado en el navegador;
- abre **todos** los WhatsApp hacia el número de Mostrodev (no al del negocio).

**Cambiar el número de WhatsApp de Mostrodev:** editar `WHATSAPP` en `clientes/_mostrodev.js`.

**Agregar un negocio nuevo (10 minutos):**
1. Copiar `clientes/pancracio-barber-shop.js` con el nuevo nombre, por ejemplo `clientes/mi-negocio.js` (minúsculas, sin acentos, con guiones).
2. Cambiar `SLUG` (igual al nombre del archivo), `NOMBRE_NEGOCIO`, `ZONA`, `HORARIO` y `SERVICIOS`. Precio desconocido = `null`.
3. Publicar. La propuesta queda en `/mi-negocio`. En local: `http://localhost:8080/?c=mi-negocio`.

Si el nombre en la URL no coincide con ningún archivo, se muestra la demo general.

## Acceso demo al Admin

- Usuario: `admin`
- Contraseña: `demo`

**No es seguridad real.** La clave está en el código del navegador y cualquiera puede verla. Solo sirve para la demostración. En la versión del cliente el panel se protege de verdad (con autenticación en servidor).

## Restablecer los datos de ejemplo

En el panel Admin, botón **Restablecer demo** → confirmar. Se borran los pedidos actuales y se cargan de nuevo los 8 leads de ejemplo (con un lead en Nuevo de más de 24 h para mostrar la alerta "Sin respuesta +24 h").

Los datos son por navegador: lo que se registra en un celular no aparece en otro dispositivo. Para la demo, mostrar la web y el panel desde el mismo celular.

## Qué NO incluye esta demo

- Backend ni base de datos (todo queda en el navegador).
- API oficial de WhatsApp (solo enlaces `wa.me` con mensaje prellenado).
- Pagos ni pasarelas.
- Login real ni seguridad del panel.
- Confirmación automática de citas, calendario, recordatorios, multi-sucursal o multi-empresa.

---
Demo creada por Mostrodev.
