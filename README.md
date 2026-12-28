<p align="center">
  <img src="public/icon/128.png" width="96" height="96" alt="Logotipo de Veilix: un candado blanco sobre fondo verde">
</p>

<h1 align="center">Veilix</h1>

<p align="center"><strong>Privacidad para WhatsApp Web.</strong><br>Funciona de forma local y no envía datos a servidores externos.</p>

<p align="center">Versión estable <strong>0.1.10</strong> · Código abierto (GPL-3.0)</p>

---

## ¿Qué es Veilix?

Veilix es una extensión de navegador que **difumina en pantalla** la información sensible de WhatsApp Web: nombres, fotos, vistas previas, mensajes y lo que escribes. Así puedes usar WhatsApp Web en la oficina, en una presentación o en un lugar público sin que otras personas lean tus conversaciones de un vistazo.

La protección es solo visual: Veilix no modifica, borra ni envía tus mensajes, y se puede activar o desactivar en cualquier momento sin recargar la página.

> Veilix es un proyecto independiente y no está afiliado a WhatsApp ni a Meta.

## Funcionalidades

Cada protección tiene su propio interruptor en el panel de Veilix, y puedes combinarlas como quieras.

| Interruptor | Qué difumina |
| --- | --- |
| **Nombres de contactos** | Los nombres de contactos y grupos en la lista de chats (también «Archivados»), el encabezado, los mensajes de grupo (con las etiquetas de miembro), las sugerencias al mencionar con @ y «Nuevo chat», y el nombre, el usuario, el teléfono, la descripción y el correo de las empresas de «Info. del contacto», y el nombre, el número de miembros y la descripción de «Info. del grupo» |
| **Fotografías de contactos** | Las fotos de perfil y los avatares de contactos y grupos |
| **Mensajes recientes** | La vista previa del último mensaje de cada chat en la lista, también en «Archivados» |
| **Mensajes de conversaciones** | El texto, las fotos, los vídeos, los documentos, la hora, el indicador «Editado» y las reacciones de los mensajes, las citas, el texto y los stickers de «Info. del mensaje», las miniaturas de archivos, enlaces y documentos de «Info. del contacto» y las tarjetas de llamada |
| **Campo de entrada** | Lo que escribes, sin impedirte escribir, corregir ni enviar |
| **Llamadas** | Durante una llamada o videollamada: la imagen de las cámaras, el nombre, la foto, el estado y la duración. Los botones siguen visibles y funcionan |

**Elige cuánto se difumina:** en el panel, el deslizador «Nivel de difuminado» va de 6 px (suave) a 30 px (máximo) y se aplica a todas las protecciones a la vez, al momento.

**Para ver algo un momento**, pasa el cursor por encima o mantén pulsado **Ctrl + Mayús + Espacio**. Al apartar el cursor o soltar las teclas, todo vuelve a difuminarse.

El panel muestra también cuatro funciones en preparación, marcadas como «Pendiente» y sin interruptor.

## 📥 Descargar Veilix

**Última versión estable: `0.1.10`**

> Descargas oficiales en la [Release `v0.1.10`](https://github.com/Felipe-Moreno-Marciales/veilix/releases/tag/v0.1.10), con el archivo `SHA256SUMS.txt` para comprobar que los paquetes no se han alterado.

| Navegador | Descarga | Estado |
| --- | --- | --- |
| 🌐 Google Chrome | [`veilix-0.1.10-chrome.zip`](https://github.com/Felipe-Moreno-Marciales/veilix/releases/download/v0.1.10/veilix-0.1.10-chrome.zip) | ✅ Disponible |
| 🌐 Brave, Opera y Vivaldi | [`veilix-0.1.10-chrome.zip`](https://github.com/Felipe-Moreno-Marciales/veilix/releases/download/v0.1.10/veilix-0.1.10-chrome.zip) | ✅ Disponible (paquete de Chrome) |
| 🌊 Microsoft Edge | [`veilix-0.1.10-edge.zip`](https://github.com/Felipe-Moreno-Marciales/veilix/releases/download/v0.1.10/veilix-0.1.10-edge.zip) | ✅ Disponible |
| 🦊 Mozilla Firefox | [`veilix-0.1.10-firefox.zip`](https://github.com/Felipe-Moreno-Marciales/veilix/releases/download/v0.1.10/veilix-0.1.10-firefox.zip) | ✅ Disponible (instalación temporal hasta que Mozilla lo firme) |
| 🧭 Apple Safari (macOS) | — | ⛔ No disponible por ahora |

**Requisitos:**
- Chrome o Edge 116 o posterior, o Firefox 140 o posterior.
- WhatsApp Web abierto en una pestaña de `https://web.whatsapp.com`.

## Instalación

### Google Chrome (y Brave, Opera y Vivaldi)

1. Descarga `veilix-0.1.10-chrome.zip` y descomprímelo en una carpeta que vayas a conservar.
2. Abre `chrome://extensions` (o `brave://extensions`, `opera://extensions` o `vivaldi://extensions`).
3. Activa el **«Modo de desarrollador»**.
4. Pulsa **«Cargar descomprimida»** y elige la carpeta que contiene `manifest.json`.
5. Abre WhatsApp Web y activa las protecciones desde el icono de Veilix.

### Microsoft Edge

1. Descarga `veilix-0.1.10-edge.zip` y descomprímelo en una carpeta que vayas a conservar.
2. Abre `edge://extensions` y activa el **«Modo de desarrollador»**.
3. Pulsa **«Cargar desempaquetada»** y elige la carpeta que contiene `manifest.json`.

Es una instalación manual. El navegador puede avisar de que la extensión está en modo de desarrollador, y algunas políticas de empresa la impiden. Para actualizar, sustituye el contenido de la carpeta y pulsa «Actualizar» en la página de extensiones.

### Mozilla Firefox

Veilix todavía no está firmado por Mozilla, y Firefox solo instala de forma permanente extensiones firmadas. Por eso, en Firefox normal se carga como complemento temporal y **desaparece al cerrar Firefox**:

1. Descarga `veilix-0.1.10-firefox.zip`. No hace falta descomprimirlo.
2. Abre `about:debugging#/runtime/this-firefox` y pulsa **«Cargar complemento temporal…»**.
3. Elige el archivo `veilix-0.1.10-firefox.zip`.

En **Firefox Developer Edition** o **Nightly** se puede instalar de forma permanente: en `about:config`, pon `xpinstall.signatures.required` en `false`, y después arrastra el archivo a `about:addons`.

Si Veilix no actúa en WhatsApp Web, abre `about:addons` → Veilix → **«Permisos»** y permite el acceso a `web.whatsapp.com`. Necesitas Firefox 140 o posterior.

### Safari

Todavía no hay instalador ni publicación en la App Store.

## Privacidad

- **Todo ocurre en tu navegador.** Veilix no tiene servidores, no envía datos a ningún sitio y no contiene telemetría ni analítica.
- **Permisos mínimos.** Solo pide guardar sus preferencias (`storage`) y solo actúa en `web.whatsapp.com`.
- **No guarda tus conversaciones.** Lee la página únicamente para decidir qué difuminar, en tu propio equipo. Lo único que almacena son tus preferencias.
- **Protección visual.** Difumina lo que se ve en pantalla. No cifra nada ni cambia lo que WhatsApp guarda o envía.
- **Código abierto.** Todo el código de Veilix es público, así que cualquiera puede comprobar que no hay telemetría ni envío de datos.

## Limitaciones

- **Validación:** Veilix se ha probado con WhatsApp Web real en Google Chrome y en Brave. Edge, Opera, Vivaldi, Firefox y Safari no se han probado todavía.
- **Partes de WhatsApp Web aún no cubiertas:** algunas, como las fotos y los vídeos de «Info. del mensaje» o las notas guardadas de un contacto, pueden quedar visibles.
- **Cambios de WhatsApp:** si WhatsApp cambia su diseño, alguna protección puede dejar de funcionar hasta que se actualice Veilix.

La lista completa está en el [historial de versiones](CHANGELOG.md#018--2026-12-16).

## Documentación

- [Historial de versiones](CHANGELOG.md).
- [Documentación técnica](docs/desarrollo.md): estado, compatibilidad, arquitectura, pruebas y versionado. Es para colaboradores.
- [Reglas del proyecto](AGENTS.md).
- [Cómo contribuir](CONTRIBUIR.md).
- [Política de seguridad](SEGURIDAD.md): cómo informar de una vulnerabilidad en privado.

## Licencia y créditos

© 2026 Felipe Moreno Marciales.

Veilix es software libre: puedes usarlo, estudiarlo, modificarlo y redistribuirlo según los términos de la [Licencia Pública General de GNU](LICENSE), versión 3 o (a tu elección) cualquier versión posterior (`GPL-3.0-or-later`). Si distribuyes una versión modificada, también debes publicar su código con la misma licencia.

Se ofrece **sin ninguna garantía**; los detalles están en la [licencia](LICENSE). Esta licencia se aplica también a todas las versiones anteriores de Veilix.

Hecho con ❤️ por **Felipe Moreno Marciales** 🇨🇴
