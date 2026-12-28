/**
 * Verificación de extremo a extremo de la extensión compilada en Chromium.
 *
 * Uso: npm run build:chrome && npm run test:extension
 *
 * - Carga `.output/chrome-mv3` en Chromium (Playwright).
 * - Bloquea TODA la red. `https://web.whatsapp.com/` se sirve con una página
 *   simulada local: no se realiza ninguna petición a WhatsApp ni a terceros.
 * - Activa funcionalidades desde el panel real y comprueba el difuminado.
 * - Comprueba los iconos del paquete y el pie del panel (crédito con la
 *   bandera SVG, sin desbordamiento horizontal) en el emergente y en la
 *   página de opciones.
 * - Guarda capturas del panel en `.output/capturas/` para revisión visual.
 *
 * La página simulada reproduce la estructura supuesta en
 * `src/nucleo/difuminado/selectores.ts`; no demuestra compatibilidad con
 * WhatsApp Web real.
 */
/* global document, getComputedStyle, DOMParser -- usados en funciones que Playwright evalúa dentro de la página */
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const EXTENSION = resolve('.output/chrome-mv3');
const CAPTURAS = resolve('.output/capturas');
const URL_WHATSAPP = 'https://web.whatsapp.com/';

const PAGINA_SIMULADA = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>WhatsApp (simulado)</title>
<style>body{font:14px system-ui;margin:0}#app{display:flex}#side{width:300px}#main{flex:1}
[role=listitem]{padding:8px;border-bottom:1px solid #ddd}img{width:40px;height:40px;background:#888}</style>
</head><body><div id="app"></div>
<script>
  // Simula el renderizado diferido de una aplicación de página única.
  setTimeout(() => {
    const app = document.getElementById('app');
    const el = (t, a = {}, ...h) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); e.append(...h); return e; };
    // Icono con su nombre en <title>, como en WhatsApp Web real.
    const icono = (nombre) => { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', '16'); svg.setAttribute('height', '16'); const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = nombre; svg.append(t); return svg; };
    const fila = (n, p) => el('div', { role: 'listitem' }, el('div', { role: 'button', tabindex: '0' },
      el('img', { alt: '' }), el('div', {}, el('div', {}, el('span', { dir: 'auto', title: n }, n), el('div', {}, '10:45')),
      el('div', {}, el('span', { 'aria-label': ' Leído ' }, icono('wds-ic-read')), el('span', { title: p }, el('span', { dir: 'ltr' }, p)), icono('wds-ic-sticker'), el('span', { 'data-icon': 'muted' })))));
    // «Nuevo chat» con la estructura observada: celda con columna de avatar (foto o SVG predeterminado
    // sobre un círculo de color) y columna de texto; la acción, fuera de las filas list-item-*.
    const svgAvatar = icono('abcdefghijklmnop'); svgAvatar.setAttribute('style', 'width:49px;height:49px;border-radius:50%;background:#d6a2ff');
    const contactoNuevoChat = (n, avatar) => el('div', { role: 'listitem', 'data-testid': 'list-item-' + n.length }, el('div', { role: 'button', tabindex: '0' },
      el('div', { 'data-testid': 'cell-frame-container' },
        el('div', { 'data-prueba': 'avatar-nuevo-chat' }, el('div', {}, el('div', { style: 'border-radius:50%' }, avatar))),
        el('div', {}, el('div', { role: 'gridcell' }, el('div', { 'data-testid': 'cell-frame-title' }, el('span', { dir: 'auto', title: n }, n)))))));
    app.append(el('div', { 'data-testid': 'new-chat-drawer' },
      el('div', { 'data-tab': '3' }, el('div', { role: 'button', 'data-testid': 'new-chat-drawer-new-group-cell' }, icono('wds-ic-group-add'), el('span', {}, 'Nuevo grupo'))),
      contactoNuevoChat('Contacto sin foto', el('div', {}, el('span', {}, svgAvatar))),
      contactoNuevoChat('Contacto con foto', el('img', { alt: '' }))));
    // «Info. del mensaje» con la estructura observada: fuera de #main, en drawer-right con kept-by-info.
    app.append(el('div', { 'data-testid': 'drawer-right' },
      el('div', { class: 'copyable-area' },
        el('span', {}, 'Info. del mensaje'),
        el('div', { 'data-testid': 'msg-container' },
          el('div', { 'data-pre-plain-text': '[10:40, 15/10/2026] Yo: ' }, el('span', { 'data-testid': 'selectable-text' }, 'Copia secreta')),
          el('div', { 'data-testid': 'sticker-container' }, el('div', { role: 'button', tabindex: '0' }, el('canvas', { width: '190', height: '190' }))),
          el('div', { 'data-testid': 'msg-meta' }, el('span', { 'data-prueba': 'hora-info' }, '10:40'))),
        el('div', { 'data-testid': 'kept-by-info' }, el('span', { 'data-prueba': 'estado-info' }, 'Leído')))));
    // Panel flotante de una llamada con la estructura observada: nombre (RF-01), estado y duración (RF-04), y los controles aparte.
    app.append(el('div', { 'data-testid': 'move_resize_component', style: 'position:fixed;right:0;bottom:0' },
      el('div', { 'data-testid': 'voip-container-audio-call' },
        el('div', { 'data-testid': 'voip-call-participant-info-name' }, el('span', { dir: 'auto', 'data-prueba': 'nombre-llamada' }, 'Marta Secreta')),
        el('div', { 'data-testid': 'voip-call-participant-info-call-state-text', 'data-prueba': 'dato-llamada' }, 'Cifrada de extremo a extremo'),
        el('span', { 'data-testid': 'voip-call-timer', role: 'timer', 'data-prueba': 'dato-llamada' }, '02:15')),
      el('div', { role: 'toolbar', 'data-prueba': 'controles-llamada' }, el('button', { type: 'button', 'aria-label': 'Colgar' }, icono('wds-ic-call-end')))));
    // Panel de una videollamada con la estructura observada: la imagen en canvas (RF-04), el nombre de la cabecera (RF-01), y el candado y los controles nítidos.
    app.append(el('div', { 'data-testid': 'move_resize_component', role: 'application', style: 'position:fixed;left:0;bottom:0' },
      el('div', {},
        el('div', { 'data-testid': 'voip-container-video-call', 'data-prueba': 'contenedor-videollamada' },
          el('div', {},
            el('canvas', { class: 'waweb-canvas-voipui', width: '120', height: '90', 'data-prueba': 'lienzo-videollamada' }),
            el('canvas', { width: '30', height: '30', 'data-prueba': 'lienzo-videollamada' }),
            el('div', { 'data-testid': 'voip-call-header' },
              el('div', { 'data-testid': 'voip-call-header-name' }, el('span', {}, el('span', { dir: 'auto', 'data-prueba': 'nombre-videollamada' }, 'Marta Secreta'))),
              el('div', { 'data-testid': 'voip-call-timer', role: 'timer' }, '0:42')),
            el('div', { role: 'toolbar' }, el('button', { type: 'button', 'aria-label': 'Cifrado', 'data-prueba': 'candado-videollamada' }, icono('ic-lock'))))),
        el('div', { role: 'toolbar', 'data-prueba': 'controles-videollamada' }, el('button', { type: 'button', 'aria-label': 'Colgar' }, icono('ic-call-end-filled'))))));
    // Sugerencias de menciones con la estructura observada: el nombre del participante (RF-01), sin el botón ni la opción «todos».
    app.append(el('div', { role: 'listbox', style: 'position:fixed;left:0;top:0' },
      el('button', { type: 'button', 'data-prueba': 'boton-mencion' },
        el('div', { 'data-testid': 'mention-all-list-item' },
          el('div', { 'data-testid': 'mention-primary', 'data-prueba': 'todos-mencion' }, el('span', { dir: 'auto' }, 'todos')))),
      el('button', { type: 'button', 'data-prueba': 'boton-mencion' },
        el('div', { 'data-testid': 'contact-mention-list-item' },
          el('div', { 'data-testid': 'mention-primary', 'data-prueba': 'nombre-mencion' }, el('span', { dir: 'auto' }, 'Marta Secreta')),
          el('div', { 'data-testid': 'mention-secondary', 'data-prueba': 'secundario-mencion' }, el('span', { dir: 'auto' }, 'Perfil Secreto'))))));
    // «Info. del contacto» con la estructura observada: nombre, usuario, teléfono (valor en el div hermano de la sección) y su etiqueta.
    app.append(el('div', { 'data-testid': 'drawer-right' },
      el('div', { 'data-testid': 'chat-info-drawer' },
        el('section', {},
          el('div', {},
            el('div', {}, el('span', { class: 'selectable-text copyable-text', 'data-testid': 'contact-info-subtitle selectable-text', dir: 'auto', 'data-prueba': 'dato-contacto' }, 'Marta Secreta')),
            el('div', {}, el('span', { class: 'selectable-text copyable-text', 'data-testid': 'selectable-text', dir: 'auto', 'data-prueba': 'dato-contacto' }, el('div', {}, el('span', {}, '@marta'))))),
          el('div', {},
            el('div', { 'data-testid': 'section-phone-number' }, el('span', { 'data-prueba': 'etiqueta-contacto' }, 'Número de teléfono')),
            el('div', {}, el('div', {}, el('span', { 'data-prueba': 'dato-contacto' }, '+57 300 0000002'))))))));
    app.append(
      el('div', { id: 'side' }, el('div', { id: 'pane-side' }, el('div', { role: 'grid' }, fila('Ana García', 'Secreto 1'), fila('Banco', 'Código 123456')))),
      el('div', { id: 'main' },
        el('header', {}, el('img', { alt: '' }), el('span', { dir: 'auto', title: 'Ana García' }, 'Ana García')),
        el('div', { role: 'application', 'data-testid': 'conversation-panel-messages' }, el('div', { role: 'row' },
          // Avatar del participante con la estructura observada: círculo de color con la inicial.
          el('div', { 'data-testid': 'group-chat-profile-picture' }, el('div', { style: 'width:28px;height:28px;border-radius:50%;background:#d6a2ff' }, el('span', { 'data-testid': 'profile-first-initial' }, 'P'))),
          el('div', { 'data-id': 'false_prueba' }, el('div', { 'data-testid': 'msg-container' },
          // Autor con la estructura observada; su nombre visible no coincide con el metadato (participante no guardado).
          el('span', { 'data-testid': 'author', role: 'button' }, '~ Participante'),
          el('div', { class: 'copyable-text', 'data-pre-plain-text': '[10:40, 15/10/2026] +57 300 0000001: ' }, el('span', { class: 'selectable-text copyable-text', dir: 'ltr' }, el('span', {}, 'Mensaje privado'))),
          el('div', { 'data-testid': 'msg-meta' }, el('span', { 'data-prueba': 'hora' }, '10:40'), el('span', { 'aria-label': ' Leído ' }, icono('wds-ic-read'))),
          el('button', { 'data-prueba': 'reaccion', type: 'button' }, '👍 1'),
          // Miniatura de vídeo con la estructura observada: dos capas con fondo en línea data:image/jpeg, una con el filtro de WhatsApp.
          el('div', { 'data-testid': 'video-content', style: 'position:relative;width:200px;height:120px' },
            el('div', { 'data-prueba': 'capa-video', style: 'position:absolute;inset:0;background-image:url(data:image/jpeg;base64,AAAA);filter:blur(8px)' }),
            el('div', { 'data-prueba': 'capa-video', style: 'position:absolute;inset:0;background-image:url(data:image/jpeg;base64,AAAA)' })),
          // Tarjeta de llamada con la estructura observada: título y estado (RF-04), sin el icono.
          el('div', { role: 'button', tabindex: '0', 'data-prueba': 'tarjeta-llamada' },
            el('div', { 'data-testid': 'call-log-system-message' },
              el('div', { 'data-testid': 'call-log-icon-chip', 'data-prueba': 'icono-llamada' }, icono('wds-ic-call')),
              el('div', {}, el('div', { 'data-prueba': 'texto-llamada' }, 'Llamada de voz'), el('span', { 'data-prueba': 'texto-llamada' }, 'Sin respuesta')))),
          // Cita con miniatura con la estructura observada (respuesta a un estado, muy probablemente): fondo data:image/jpeg en quoted-message.
          el('div', { 'data-testid': 'quoted-message' },
            el('div', { role: 'button', tabindex: '0', 'data-prueba': 'boton-cita' },
              el('div', { role: '' }, el('span', { dir: 'auto', 'data-prueba': 'encabezado-cita' }, 'Tú · Estados')),
              // Duración como texto directo, junto al icono chat-msg-symbol y al texto citado (estructura observada).
              el('div', { role: 'button', 'data-prueba': 'duracion-cita' },
                el('div', { 'data-testid': 'chat-msg-symbol' }, icono('status-v-ic')),
                '0:18',
                el('span', { class: 'quoted-mention selectable-text copyable-text', 'data-testid': 'selectable-text', dir: 'auto', 'data-prueba': 'texto-duracion' }, 'Hola!')),
              el('div', { 'data-prueba': 'miniatura-cita', style: 'width:58px;height:58px;background-image:url(data:image/jpeg;base64,AAAA)' }))),
          // Documento adjunto con la estructura observada: nombre, formato y tamaño dentro de document-thumb.
          el('div', { 'data-testid': 'document-thumb', role: 'button', tabindex: '0' },
            el('div', {}, el('span', { 'data-icon': 'document-PNG-icon', 'data-prueba': 'dibujo-documento' }, icono('document-icon')), el('div', { 'data-prueba': 'dato-documento' }, 'PNG')),
            el('span', { dir: 'auto', 'data-prueba': 'dato-documento' }, 'captura-secreta.png'),
            el('span', { 'data-testid': 'type', 'data-prueba': 'dato-documento' }, 'PNG'),
            el('span', { title: '245 kB', 'data-prueba': 'dato-documento' }, '245 kB'),
            el('button', { type: 'button', 'aria-label': 'Descargar', 'data-prueba': 'descargar-documento' }, icono('wds-ic-download'))))))),
        el('footer', {},
          // Recuadro «Responder» con la estructura observada en WhatsApp Web real (la posición de la X es supuesta).
          el('div', { 'data-testid': 'popup_panel' },
            el('div', { 'data-testid': 'quoted-message' },
              el('span', { 'data-testid': 'author' }, 'Ana García'),
              el('span', { class: 'quoted-mention selectable-text copyable-text', 'data-testid': 'selectable-text' }, 'Texto citado secreto')),
            el('button', { 'aria-label': 'Cancelar respuesta' }, icono('wds-ic-close'))),
          el('div', { contenteditable: 'true', role: 'textbox', 'aria-label': 'Escribe un mensaje' }, el('p', {}, el('br'))))));
  }, 300);
</script></body></html>`;

const VERSION = JSON.parse(readFileSync('package.json', 'utf8')).version;
const MANIFIESTO = JSON.parse(readFileSync(join(EXTENSION, 'manifest.json'), 'utf8'));

let fallos = 0;
function comprobar(condicion, descripcion) {
  console.log(`${condicion ? '✔' : '✘'} ${descripcion}`);
  if (!condicion) fallos++;
}

const perfil = mkdtempSync(join(tmpdir(), 'veilix-e2e-'));
const contexto = await chromium.launchPersistentContext(perfil, {
  channel: 'chromium',
  headless: true,
  args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
});

try {
  const peticionesExternas = [];
  await contexto.route('**/*', (ruta) => {
    const url = ruta.request().url();
    if (url === URL_WHATSAPP) {
      return ruta.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: PAGINA_SIMULADA });
    }
    if (url.startsWith('chrome-extension://') || url.startsWith('data:')) return ruta.continue();
    peticionesExternas.push(url);
    return ruta.abort();
  });

  // Identificador de la extensión desde chrome://extensions.
  const gestion = await contexto.newPage();
  await gestion.goto('chrome://extensions');
  const idExtension = await gestion.locator('extensions-item').first().getAttribute('id');
  comprobar(Boolean(idExtension), `extensión cargada (${idExtension})`);
  await gestion.close();

  const whatsapp = await contexto.newPage();
  await whatsapp.goto(URL_WHATSAPP);
  const filtro = (selector) =>
    whatsapp.$eval(selector, (e) => {
      for (let a = e; a; a = a.parentElement) if (getComputedStyle(a).filter !== 'none') return 'blur';
      return 'none';
    });

  await whatsapp.waitForSelector('#pane-side span[title="Ana García"]');
  comprobar((await filtro('#pane-side span[title="Ana García"]')) === 'none', 'sin preferencias, nada se difumina');

  // Activar desde el panel real.
  const panel = await contexto.newPage();
  await panel.setViewportSize({ width: 380, height: 760 });
  await panel.goto(`chrome-extension://${idExtension}/popup.html`);
  for (const nombre of [
    'Difuminar nombres de contactos',
    'Difuminar fotografías de contactos',
    'Difuminar mensajes recientes',
    'Difuminar mensajes de conversaciones',
    'Difuminar el campo de entrada',
    'Difuminar llamadas',
  ]) {
    const interruptor = panel.getByRole('switch', { name: nombre });
    await interruptor.click();
    await panel.waitForFunction(
      (n) => [...document.querySelectorAll('[role=switch]')].some(
        (s) => s.getAttribute('aria-labelledby') && document.getElementById(s.getAttribute('aria-labelledby'))?.textContent === n && s.getAttribute('aria-checked') === 'true',
      ),
      nombre,
    );
  }
  comprobar((await panel.getByRole('switch').count()) === 6, 'el panel muestra exactamente 6 interruptores');
  const esEstable = !VERSION.includes('-');
  comprobar(
    esEstable
      ? MANIFIESTO.version === VERSION && MANIFIESTO.version_name === undefined
      : MANIFIESTO.version_name === VERSION && /^\d+\.\d+\.\d+\.\d+$/.test(MANIFIESTO.version),
    `manifiesto: version ${MANIFIESTO.version}, version_name ${MANIFIESTO.version_name ?? '—'} (package.json: ${VERSION})`,
  );
  comprobar(
    (await panel.getByText(new RegExp(`^Veilix ${VERSION.replaceAll('.', '\\.')}( \\(|$)`)).count()) === 1,
    `el panel muestra «Veilix ${VERSION}»`,
  );
  comprobar((await panel.getByText('Pendiente', { exact: true }).count()) === 4, 'el panel muestra 4 funcionalidades pendientes');

  const iconos = Object.entries(MANIFIESTO.icons ?? {});
  comprobar(
    iconos.length === 5 &&
      iconos.every(([tamano, ruta]) => readFileSync(join(EXTENSION, ruta)).equals(readFileSync(resolve('public/icon', `${tamano}.png`)))),
    `el paquete incluye los ${iconos.length} iconos de public/icon (candado)`,
  );

  // Pie del panel: crédito justo después de la versión, con la bandera SVG en lugar del emoji 🇨🇴,
  // sin enlaces ni desbordamiento horizontal.
  const CREDITO = 'Hecho con ❤️ por Felipe Moreno Marciales';
  const revisarPie = (pagina) =>
    pagina.evaluate((credito) => {
      const version = document.querySelector('.panel__version');
      const elemento = version?.nextElementSibling;
      const caja = elemento?.getBoundingClientRect();
      const bandera = elemento?.lastChild;
      const cajaBandera = bandera?.localName === 'svg' ? bandera.getBoundingClientRect() : null;
      return {
        exacto: elemento?.textContent === credito,
        bandera:
          cajaBandera !== null &&
          bandera.getAttribute('aria-label') === 'Bandera de Colombia' &&
          cajaBandera.width === 12 &&
          cajaBandera.height === 8 &&
          [...bandera.querySelectorAll('rect')].map((r) => getComputedStyle(r).fill).join(' ') ===
            'rgb(252, 209, 22) rgb(0, 56, 147) rgb(206, 17, 38)',
        visible: Boolean(caja && caja.width > 0 && caja.height > 0 && caja.right <= document.documentElement.clientWidth),
        sinEnlaces: document.querySelector('.panel__pie a') === null,
        sinDesbordamiento: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      };
    }, CREDITO);
  const opciones = await contexto.newPage();
  await opciones.setViewportSize({ width: 1280, height: 800 });
  await opciones.goto(`chrome-extension://${idExtension}/options.html`);
  await opciones.getByText(CREDITO).waitFor();
  mkdirSync(CAPTURAS, { recursive: true });
  for (const esquema of ['light', 'dark']) {
    for (const [nombre, pagina] of [['emergente', panel], ['opciones', opciones]]) {
      await pagina.emulateMedia({ colorScheme: esquema });
      const pie = await revisarPie(pagina);
      comprobar(
        pie.exacto && pie.bandera && pie.visible && pie.sinEnlaces && pie.sinDesbordamiento,
        `${nombre} (${esquema === 'light' ? 'claro' : 'oscuro'}): crédito exacto tras la versión, con la bandera SVG (12 × 8 px), sin enlaces ni desplazamiento horizontal`,
      );
    }
    const sufijo = esquema === 'light' ? 'claro' : 'oscuro';
    await panel.screenshot({ path: join(CAPTURAS, `panel-${sufijo}.png`), fullPage: true, animations: 'disabled' });
    await opciones.screenshot({ path: join(CAPTURAS, `opciones-${sufijo}.png`), fullPage: true, animations: 'disabled' });
  }
  await opciones.close();

  // Cambios aplicados en caliente, sin recargar WhatsApp.
  await whatsapp.bringToFront();
  await whatsapp.mouse.move(1000, 700);
  await whatsapp.waitForFunction(() => document.querySelectorAll('style[data-veilix-estilo]').length === 6);
  for (const [selector, descripcion] of [
    ['#pane-side span[title="Ana García"]', 'nombre en la lista'],
    ['#pane-side span[title="Secreto 1"] > span', 'vista previa'],
    ['#pane-side img', 'fotografía en la lista'],
    ['#main header span[dir="auto"]', 'nombre en el encabezado'],
    ['#main header img', 'fotografía en el encabezado'],
    ['.selectable-text span', 'mensaje de la conversación'],
    ['#main footer [contenteditable]', 'campo de entrada'],
  ]) {
    comprobar((await filtro(selector)) === 'blur', `difuminado en caliente: ${descripcion}`);
  }
  comprobar((await filtro('#pane-side [data-icon="muted"]')) === 'none', 'los iconos no se difuminan');
  comprobar((await filtro('[data-prueba="hora"]')) === 'blur', 'difuminado en caliente: hora del mensaje');
  comprobar((await filtro('[data-prueba="reaccion"]')) === 'blur', 'difuminado en caliente: reacción del mensaje');
  comprobar((await filtro('#pane-side [aria-label=" Leído "] svg')) === 'blur', 'difuminado en caliente: indicador de leído en la lista');
  comprobar((await filtro('#main [data-testid="msg-meta"] svg')) === 'blur', 'difuminado en caliente: indicador de leído en el mensaje');
  comprobar((await filtro('#pane-side span[title="Secreto 1"] ~ svg')) === 'none', 'el icono de sticker no se difumina');
  comprobar((await filtro('#main [data-testid="msg-container"] > [data-testid="author"]')) === 'blur', 'difuminado en caliente: autor no guardado con nombre distinto del metadato');
  // Mensaje nuevo con la estructura observada de una etiqueta de miembro: rama del autor y, justo después, la de la etiqueta.
  // En la rama del cuerpo, un control de la misma forma («Leer más») que no debe difuminarse.
  await whatsapp.evaluate(() => {
    const crear = (etiqueta, atributos = {}, ...hijos) => {
      const e = document.createElement(etiqueta);
      for (const [nombre, valor] of Object.entries(atributos)) e.setAttribute(nombre, valor);
      e.append(...hijos);
      return e;
    };
    const control = (texto, prueba) => crear('div', { role: 'button', tabindex: '0' }, crear('span', { 'data-prueba': prueba }, texto));
    document.querySelector('#main [data-testid="conversation-panel-messages"]').append(
      crear('div', { role: 'row' }, crear('div', { 'data-id': 'false_etiqueta' }, crear('div', { 'data-testid': 'msg-container' },
        crear('div', {}, crear('div', {}, crear('span', { 'data-testid': 'author', role: 'button' }, 'Bruno')), crear('div', {}, control('El crack', 'etiqueta-miembro'))),
        crear('div', {}, crear('div', { 'data-pre-plain-text': '[10:41, 15/10/2026] Bruno: ' }, crear('span', { class: 'selectable-text' }, 'Texto largo')), control('Leer más', 'leer-mas'))))),
    );
  });
  // Mensaje editado con la estructura observada: msg-meta › div › span › [indicador «Editado», span con la hora].
  await whatsapp.evaluate(() => {
    const crear = (etiqueta, atributos = {}, ...hijos) => {
      const e = document.createElement(etiqueta);
      for (const [nombre, valor] of Object.entries(atributos)) e.setAttribute(nombre, valor);
      e.append(...hijos);
      return e;
    };
    document.querySelector('#main [data-testid="conversation-panel-messages"]').append(
      crear('div', { role: 'row' }, crear('div', { 'data-id': 'false_editado' }, crear('div', { 'data-testid': 'msg-container' },
        crear('div', { 'data-pre-plain-text': '[10:42, 15/10/2026] Bruno: ' }, crear('span', { class: 'selectable-text' }, 'Texto corregido')),
        crear('div', { 'data-testid': 'msg-meta' }, crear('div', {}, crear('span', {},
          crear('span', { 'data-prueba': 'editado' }, 'Editado'), crear('span', {}, crear('span', { 'data-prueba': 'hora-editado' }, '10:42')))))))),
    );
  });
  await whatsapp.waitForFunction(() => getComputedStyle(document.querySelector('[data-prueba="etiqueta-miembro"]')).filter === 'blur(6px)');
  comprobar(
    (await whatsapp.evaluate(() => {
      const etiqueta = document.querySelector('[data-prueba="etiqueta-miembro"]');
      let filtros = 0;
      for (let a = etiqueta; a; a = a.parentElement) if (getComputedStyle(a).filter !== 'none') filtros++;
      return filtros;
    })) === 1 && (await filtro('[data-prueba="leer-mas"]')) === 'none',
    'difuminado en caliente: etiqueta de miembro de un mensaje nuevo (un solo filtro), sin el «Leer más» de forma parecida',
  );
  comprobar(
    (await whatsapp.evaluate(() => {
      const editado = document.querySelector('[data-prueba="editado"]');
      let filtros = 0;
      for (let a = editado; a; a = a.parentElement) if (getComputedStyle(a).filter !== 'none') filtros++;
      return getComputedStyle(editado).filter === 'blur(6px)' && filtros === 1;
    })) && (await filtro('[data-prueba="hora-editado"]')) === 'blur',
    'difuminado en caliente: indicador «Editado» de un mensaje nuevo (un solo filtro), y su hora',
  );
  // «Info. del contacto» con la estructura observada en 0.1.8: usuario en contact-info-secondary-title,
  // descripción con la etiqueta en un h2 y galería media-gallery de «Archivos, enlaces y documentos».
  await whatsapp.evaluate(() => {
    const crear = (etiqueta, atributos = {}, ...hijos) => {
      const e = document.createElement(etiqueta);
      for (const [nombre, valor] of Object.entries(atributos)) e.setAttribute(nombre, valor);
      e.append(...hijos);
      return e;
    };
    document.getElementById('app').append(
      crear('div', { 'data-testid': 'drawer-right' }, crear('div', { 'data-testid': 'chat-info-drawer' }, crear('section', {},
        crear('div', {}, crear('div', {},
          crear('span', { style: 'min-height: 0' }, crear('div', {}, crear('div', {}, crear('span', { 'data-testid': 'contact-info-subtitle selectable-text', dir: 'auto', 'data-prueba': 'nombre-info' }, 'Ana García')))),
          crear('div', { 'data-testid': 'contact-info-secondary-title' }, crear('span', { 'data-testid': 'selectable-text', dir: 'auto', 'data-prueba': 'usuario-info' }, crear('span', {}, '@ana'))))),
        crear('div', {},
          crear('div', {}, crear('div', {}, crear('div', {}, crear('h2', {}, crear('span', { 'data-prueba': 'etiqueta-info' }, 'Info.'))))),
          crear('div', {}, crear('span', {}, crear('div', {}, crear('span', { 'data-testid': 'selectable-text', dir: 'auto', title: 'Frase', 'data-prueba': 'descripcion-info' }, 'Frase privada'))))),
        crear('div', {},
          crear('div', { role: 'none' }, crear('div', { role: 'button', 'data-testid': 'block-media-links-docs', tabindex: '0', 'data-prueba': 'fila-multimedia' }, crear('span', {}, 'Archivos, enlaces y documentos'))),
          crear('div', { 'data-testid': 'media-gallery', 'data-prueba': 'galeria-info' }, crear('div', { 'data-testid': 'media-canvas' }, crear('div', { 'data-testid': 'media-canvas-img', 'data-prueba': 'miniatura-info' }))))))),
    );
  });
  await whatsapp.waitForFunction(() => getComputedStyle(document.querySelector('[data-prueba="galeria-info"]')).filter === 'blur(6px)');
  comprobar(
    (await whatsapp.evaluate(() =>
      ['nombre-info', 'usuario-info', 'descripcion-info', 'miniatura-info'].every((prueba) => {
        let filtros = 0;
        for (let a = document.querySelector(`[data-prueba="${prueba}"]`); a; a = a.parentElement) if (getComputedStyle(a).filter !== 'none') filtros++;
        return filtros === 1;
      }),
    )) &&
      (await filtro('[data-prueba="etiqueta-info"]')) === 'none' &&
      (await filtro('[data-prueba="fila-multimedia"]')) === 'none',
    'difuminado en caliente: nombre, usuario, descripción y miniaturas de «Info. del contacto» (un solo filtro), sin la etiqueta «Info.» ni el encabezado de la galería',
  );
  // «Info. del grupo» con la estructura observada en 0.1.9: nombre, línea de miembros y descripción, con «Leer más» fuera.
  await whatsapp.evaluate(() => {
    const crear = (etiqueta, atributos = {}, ...hijos) => {
      const e = document.createElement(etiqueta);
      for (const [nombre, valor] of Object.entries(atributos)) e.setAttribute(nombre, valor);
      e.append(...hijos);
      return e;
    };
    document.getElementById('app').append(
      crear('div', { 'data-testid': 'drawer-right' }, crear('div', { 'data-testid': 'chat-info-drawer' }, crear('section', { 'data-testid': 'group-info-drawer-body' },
        crear('span', { 'data-testid': 'group-info-drawer-subject-input-read-only selectable-text', dir: 'auto', 'data-prueba': 'grupo-nombre' }, 'Grupo privado'),
        crear('div', { 'data-testid': 'group-info-top-card-subtitle', 'data-prueba': 'grupo-miembros' }, crear('span', { dir: 'auto' }, 'Grupo · ', crear('button', { type: 'button' }, '25 miembros'))),
        crear('div', { 'data-testid': 'group-info-drawer-description-container' },
          crear('span', { 'data-testid': 'group-info-drawer-description-title-input-read-only selectable-text', dir: 'auto', 'data-prueba': 'grupo-descripcion' }, crear('span', {}, 'Descripción privada')),
          crear('button', { type: 'button', 'data-prueba': 'grupo-leer-mas' }, 'Leer más'))))),
    );
  });
  await whatsapp.waitForFunction(() => getComputedStyle(document.querySelector('[data-prueba="grupo-nombre"]')).filter === 'blur(6px)');
  comprobar(
    (await filtro('[data-prueba="grupo-miembros"]')) === 'blur' &&
      (await filtro('[data-prueba="grupo-descripcion"]')) === 'blur' &&
      (await filtro('[data-prueba="grupo-leer-mas"]')) === 'none',
    'difuminado en caliente: nombre, miembros y descripción de «Info. del grupo», sin «Leer más»',
  );
  // «Info. del contacto» de una empresa con la estructura observada en 0.1.10.
  await whatsapp.evaluate(() => {
    const plantilla = new DOMParser().parseFromString(
      `<div data-testid="drawer-right"><div data-testid="chat-info-drawer"><section>
        <div><div><div><div data-testid="business-top-card-name-title"><div><div><span role="link" data-testid="selectable-text" dir="auto" data-prueba="empresa-dato">Empresa</span></div></div></div><span data-prueba="empresa-dato">+57 300 1234567</span></div></div></div>
        <div><div role="button" data-testid="business-title" data-prueba="empresa-nitido">Esta es una cuenta de empresa.</div></div>
        <div><div><div><span data-testid="selectable-text" dir="auto" data-prueba="empresa-dato"><span>Descripción</span></span></div></div><div><div><a data-testid="business-info-email" data-prueba="empresa-dato">privado@ejemplo.test</a></div></div></div>
        <div><div data-testid="section-about-and-phone-number" data-prueba="empresa-nitido"><span>Info. y número de teléfono</span></div><div data-testid="container"><div><div><span data-testid="selectable-text" dir="auto" data-prueba="empresa-dato">+57 300 1234567</span></div></div></div></div>
        <div><div role="button" data-testid="li-block" data-prueba="empresa-nitido"><span>Bloquear a <span dir="auto" data-prueba="empresa-dato">Empresa</span></span></div></div>
      </section></div></div>`,
      'text/html',
    );
    document.getElementById('app').append(...plantilla.body.children);
  });
  await whatsapp.waitForFunction(() => getComputedStyle(document.querySelector('[data-prueba="empresa-dato"]')).filter === 'blur(6px)');
  comprobar(
    await whatsapp.evaluate(() => {
      const filtrosDe = (prueba) => [...document.querySelectorAll(`[data-prueba="${prueba}"]`)].map((e) => getComputedStyle(e).filter);
      const datos = filtrosDe('empresa-dato');
      return datos.length === 6 && datos.every((f) => f === 'blur(6px)') && filtrosDe('empresa-nitido').every((f) => f === 'none');
    }),
    'difuminado en caliente: nombre, teléfonos, descripción, correo y «Bloquear a …» de una empresa, sin botones ni etiquetas',
  );
  comprobar((await filtro('#main footer [data-testid="quoted-message"] [data-testid="selectable-text"]')) === 'blur', 'difuminado en caliente: texto citado del recuadro «Responder»');
  comprobar((await filtro('#main footer [aria-label="Cancelar respuesta"] svg')) === 'none', 'la X del recuadro «Responder» no se difumina');
  comprobar(
    (await whatsapp.evaluate(() => [...document.querySelectorAll('[data-prueba="avatar-nuevo-chat"]')].map((c) => getComputedStyle(c).filter).join(' '))) === 'blur(6px) blur(6px)',
    'difuminado en caliente: avatares de «Nuevo chat» (predeterminado y foto), un filtro por columna',
  );
  comprobar((await filtro('[data-testid="new-chat-drawer-new-group-cell"] svg')) === 'none', 'el icono de «Nuevo grupo» no se difumina');
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-testid="group-chat-profile-picture"]')).filter)) === 'blur(6px)',
    'difuminado en caliente: avatar del participante en el grupo (inicial), un solo filtro en su contenedor',
  );
  comprobar((await filtro('[data-testid="conversation-panel-messages"] > [role="row"]')) === 'none', 'la fila del mensaje del grupo no se difumina entera');
  comprobar(
    (await whatsapp.$$eval('[data-prueba="capa-video"]', (capas) => capas.map((c) => getComputedStyle(c).filter).join())) === 'blur(6px),blur(6px)' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-testid="video-content"]')).filter)) === 'none',
    'difuminado en caliente: las dos capas de la miniatura de vídeo, sin filtro en video-content',
  );
  comprobar(
    (await whatsapp.$$eval('[data-prueba="dato-documento"]', (datos) => datos.map((d) => getComputedStyle(d).filter).join())) === 'blur(6px),blur(6px),blur(6px),blur(6px)' &&
      (await filtro('[data-prueba="dibujo-documento"]')) === 'none' &&
      (await filtro('[data-testid="document-thumb"]')) === 'none' &&
      (await filtro('[data-prueba="descargar-documento"]')) === 'none',
    'difuminado en caliente: nombre, formato, tamaño y etiqueta del icono del documento, sin el dibujo, la tarjeta ni el botón de descarga',
  );
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="miniatura-cita"]')).filter)) === 'blur(6px)' &&
      (await filtro('[data-prueba="boton-cita"]')) === 'none' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="encabezado-cita"]').parentElement).filter)) === 'none',
    'difuminado en caliente: miniatura de la cita, sin la cita ni el contenedor del encabezado',
  );
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="duracion-cita"]')).filter)) === 'blur(6px)' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="texto-duracion"]')).filter)) === 'none',
    'difuminado en caliente: duración de la cita con su icono y su texto citado, con un solo filtro',
  );
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="encabezado-cita"]')).filter)) === 'blur(6px)',
    'difuminado en caliente: encabezado «Tú · Estados» de la cita (solo el span)',
  );
  comprobar(
    (await whatsapp.$$eval('[data-prueba="dato-contacto"]', (datos) => datos.map((d) => getComputedStyle(d).filter).join())) === 'blur(6px),blur(6px),blur(6px)' &&
      (await filtro('[data-prueba="etiqueta-contacto"]')) === 'none',
    'difuminado en caliente: nombre, usuario y teléfono de «Info. del contacto», sin la etiqueta',
  );
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="nombre-llamada"]')).filter)) === 'blur(6px)' &&
      (await whatsapp.$$eval('[data-prueba="dato-llamada"], [data-prueba="texto-llamada"]', (datos) => datos.map((d) => getComputedStyle(d).filter).join())) === 'blur(6px),blur(6px),blur(6px),blur(6px)' &&
      (await filtro('[data-prueba="controles-llamada"] button')) === 'none' &&
      (await filtro('[data-prueba="icono-llamada"]')) === 'none' &&
      (await filtro('[data-prueba="tarjeta-llamada"]')) === 'none',
    'difuminado en caliente: nombre, estado y duración de la llamada y textos de su tarjeta, sin controles, icono ni tarjeta',
  );
  comprobar(
    (await whatsapp.$$eval('[data-prueba="lienzo-videollamada"]', (lienzos) => lienzos.map((l) => getComputedStyle(l).filter).join())) === 'blur(6px),blur(6px)' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="nombre-videollamada"]')).filter)) === 'blur(6px)' &&
      (await filtro('[data-prueba="contenedor-videollamada"]')) === 'none' &&
      (await filtro('[data-prueba="candado-videollamada"]')) === 'none' &&
      (await filtro('[data-prueba="controles-videollamada"] button')) === 'none',
    'difuminado en caliente: imagen (canvas) y nombre de la videollamada, sin el contenedor, el candado ni los controles',
  );
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="nombre-mencion"]')).filter)) === 'blur(6px)' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="nombre-mencion"] span')).filter)) === 'none' &&
      (await filtro('[data-prueba="todos-mencion"]')) === 'none' &&
      (await whatsapp.$$eval('[data-prueba="boton-mencion"]', (botones) => botones.map((b) => getComputedStyle(b).filter).join())) === 'none,none',
    'difuminado en caliente: nombre de la sugerencia de mención (un solo filtro), sin «todos» ni el botón',
  );
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="secundario-mencion"]')).filter)) === 'blur(6px)' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-prueba="secundario-mencion"] span')).filter)) === 'none',
    'difuminado en caliente: información secundaria de la sugerencia de mención (un solo filtro)',
  );
  comprobar((await filtro('[data-testid="drawer-right"] [data-testid="selectable-text"]')) === 'blur', 'difuminado en caliente: texto de «Info. del mensaje»');
  comprobar(
    (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-testid="drawer-right"] [data-testid="sticker-container"] canvas')).filter)) === 'blur(6px)' &&
      (await whatsapp.evaluate(() => getComputedStyle(document.querySelector('[data-testid="drawer-right"] [data-testid="sticker-container"]')).filter)) === 'none',
    'difuminado en caliente: sticker de «Info. del mensaje» (canvas), sin filtro en su contenedor',
  );
  comprobar(
    (await filtro('[data-testid="drawer-right"] [data-prueba="hora-info"]')) === 'none' && (await filtro('[data-testid="drawer-right"] [data-prueba="estado-info"]')) === 'none',
    'la hora y el estado «Leído» de «Info. del mensaje» no se difuminan',
  );

  // Intensidad común desde el deslizador real del panel: 30 px en todo, sin recargar WhatsApp.
  const deslizador = panel.getByRole('slider', { name: 'Nivel de difuminado' });
  comprobar(
    (await deslizador.getAttribute('min')) === '6' && (await deslizador.getAttribute('max')) === '30' && (await deslizador.inputValue()) === '6',
    'el panel muestra el nivel de difuminado de 6 a 30 px, en 6 px',
  );
  await deslizador.focus();
  await panel.keyboard.press('End');
  await whatsapp.waitForFunction(() => document.querySelector('style[data-veilix-intensidad]')?.textContent?.includes('30px'));
  const filtrosA30 = await whatsapp.evaluate(() =>
    [
      '#pane-side span[title="Ana García"]',
      '#main .selectable-text span',
      '[data-prueba="nombre-videollamada"]',
      '[data-prueba="lienzo-videollamada"]',
    ].map((selector) => {
      for (let a = document.querySelector(selector); a; a = a.parentElement) {
        const filtro = getComputedStyle(a).filter;
        if (filtro !== 'none') return filtro;
      }
      return 'none';
    }),
  );
  comprobar(
    filtrosA30.every((f) => f === 'blur(30px)') && (await whatsapp.$$eval('style[data-veilix-intensidad]', (hojas) => hojas.length)) === 1,
    `nivel de difuminado en 30 px desde el panel, sin recargar: ${filtrosA30.join(', ')}`,
  );
  // Pausa de una persona entre dos pulsaciones: el panel recibe el nivel ya guardado de forma asíncrona, y en 0.1.9
  // una vuelta al valor anterior en menos de unos 5 ms no se guarda (limitación conocida, ver CHANGELOG.md).
  await panel.waitForTimeout(500);
  await panel.keyboard.press('Home');
  await whatsapp.waitForFunction(() => document.querySelector('style[data-veilix-intensidad]')?.textContent?.includes('6px'));

  await whatsapp.screenshot({ path: join(CAPTURAS, 'whatsapp-simulado-difuminado.png') });

  // Persistencia y protección desde la carga inicial.
  await whatsapp.reload();
  await whatsapp.waitForSelector('#pane-side span[title="Ana García"]');
  comprobar((await filtro('#pane-side span[title="Ana García"]')) === 'blur', 'tras recargar, la protección sigue activa');

  // Desactivar una funcionalidad no afecta al resto.
  await panel.reload();
  await panel.getByRole('switch', { name: 'Difuminar nombres de contactos' }).click();
  await whatsapp.waitForFunction(() => document.querySelectorAll('style[data-veilix-estilo]').length === 5);
  comprobar((await filtro('#pane-side span[title="Ana García"]')) === 'none', 'al desactivar nombres se revelan sin recargar');
  comprobar((await filtro('#main .selectable-text span')) === 'blur', 'los mensajes siguen difuminados');

  comprobar(
    peticionesExternas.length === 0,
    `ninguna petición de red externa${peticionesExternas.length ? `: ${peticionesExternas.join(', ')}` : ''}`,
  );
} finally {
  await contexto.close();
  rmSync(perfil, { recursive: true, force: true });
}

if (fallos > 0) {
  console.error(`\n${fallos} comprobación(es) fallida(s).`);
  process.exit(1);
}
console.log(`\nTodas las comprobaciones pasaron. Capturas en ${CAPTURAS}`);
