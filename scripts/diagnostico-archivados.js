/* global document, getComputedStyle, console, URL, Node, window, setTimeout, copy -- fragmento para la consola del navegador */
/**
 * Diagnóstico ANONIMIZADO de la vista «Archivados» de WhatsApp Web (RF-01,
 * RF-02 y RF-03). Con 0.1.9-beta.2, el propietario mostró en Chrome que en
 * «Archivados» el nombre de un chat queda visible (la foto sí se difumina).
 * RF-01 y RF-03 solo buscan filas dentro de `#pane-side`; que «Archivados» se
 * abra en otro panel es una HIPÓTESIS que este diagnóstico comprueba.
 *
 * Qué muestra:
 * - El contexto: estilos de Veilix cargados, si `#pane-side` existe y se ve, y
 *   cuántas filas visibles tiene.
 * - Cada fila visible (F#) con `role="listitem"` o `role="row"` fuera de
 *   `#pane-side` y de `#main`: su cadena de antecesores anonimizada, su
 *   esqueleto (textos solo con longitud y forma, iconos por su nombre,
 *   imágenes por el tipo de origen), las marcas de Veilix y dónde está el
 *   filtro de cada texto.
 * - El contenedor común de esas filas (L), sus `id` y `data-testid`
 *   (anonimizados) y variantes de selector A1 a A4 con sus coincidencias, para
 *   medir colisiones con otros paneles.
 * - Durante 60 segundos, un contorno naranja en cada fila F# y uno azul en el
 *   contenedor L. Después se retira solo. El resumen se copia al portapapeles
 *   si la consola lo permite.
 *
 * Uso: con RF-01, RF-02 y RF-03 activadas, abre «Archivados» en la lista de
 * chats, deja el cursor fuera de la lista, no pulses ninguna tecla, abre la
 * consola (F12), pega este archivo completo y pulsa Intro.
 *
 * Privacidad:
 * - No modifica el contenido de la página, no descarga nada ni hace
 *   peticiones. Solo añade, durante 60 segundos, un `<style>` y atributos
 *   `data-diagnostico-veilix-*` para los contornos, y los retira.
 * - No muestra nombres, mensajes, teléfonos, `data-id`, `title`, `aria-label`,
 *   `alt` ni direcciones. Solo se muestran tal cual los textos genéricos de la
 *   interfaz de una lista cerrada («Archivados», «Llamada», «Foto»…); del
 *   resto, la longitud y su forma. Los `data-testid` y los `id` se anonimizan.
 *   Revisa el resultado antes de compartirlo.
 */
(() => {
  const DURACION_MARCAS = 60_000;
  const ATRIBUTO_MARCA = 'data-diagnostico-veilix-archivados';
  const MAXIMO_FILAS = 8;
  const MAXIMO_NODOS = 60;
  const MAXIMO_ANTECESORES = 14;

  /**
   * `data-testid` o `id` anonimizado: números como «#», nada tras «@» ni tras `list-item-`, y «…» en lugar de
   * cualquier fragmento con mayúsculas o de más de 24 caracteres.
   */
  const limpiar = (valor) =>
    valor
      .replace(/^(list-item-).+$/, '$1…')
      .replace(/@.*$/, '@…')
      .replace(/[^-_.:@…\s]*[A-Z][^-_.:@…\s]*|[^-_.:@…\s]{25,}/g, '…')
      .replace(/\d+/g, '#');
  /** Un valor que se puede usar tal cual en un selector: el anonimizado no cambia nada. */
  const seguro = (valor) => valor !== null && valor !== '' && limpiar(valor) === valor;
  /** Textos genéricos de la interfaz (español e inglés). Cualquier otro texto se anonimiza. */
  const GENERICOS = new Set([
    'archivados', 'archivado', 'chats archivados', 'llamada', 'llamada de voz', 'videollamada', 'llamada perdida', 'llamada de voz perdida',
    'videollamada perdida', 'foto', 'vídeo', 'video', 'audio', 'mensaje de voz', 'sticker', 'gif', 'documento', 'ubicación', 'ubicación en tiempo real',
    'contacto', 'encuesta', 'tú', 'escribiendo…', 'escribiendo...', 'grabando audio…', 'se eliminó este mensaje', 'eliminaste este mensaje',
    'ayer', 'hoy', 'silenciado', 'fijado', 'no leído', 'no leídos',
    'archived', 'call', 'voice call', 'video call', 'missed call', 'missed voice call', 'missed video call', 'photo', 'voice message', 'document',
    'location', 'live location', 'contact', 'poll', 'you', 'typing…', 'typing...', 'this message was deleted', 'you deleted this message',
    'yesterday', 'today', 'muted', 'pinned', 'unread',
  ]);

  const normalizar = (texto) => texto.replace(/[‎‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
  const textoPropio = (elemento) =>
    normalizar(
      [...elemento.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join(''),
    );
  const describirTexto = (texto) => {
    if (GENERICOS.has(texto.toLowerCase())) return `GENÉRICO=«${texto}»`;
    const partes = [`texto(${texto.length})`];
    if (/^\d{1,2}[:.]\d{2}\s?([ap]\.?\s?m\.?)?$/i.test(texto)) partes.push('PARECE-HORA');
    else if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(texto)) partes.push('PARECE-FECHA');
    if (/^\+?[\d\s().-]{7,}$/.test(texto) && /\d{6,}/.test(texto.replace(/\D/g, ''))) partes.push('PARECE-TELÉFONO');
    if (/^\d{1,4}$/.test(texto)) partes.push('PARECE-CONTADOR');
    if (/\p{Extended_Pictographic}/u.test(texto)) partes.push('CON-EMOJI');
    return partes.join(' ');
  };
  const tipoOrigen = (url) => {
    if (!url) return 'sin origen';
    if (url.startsWith('blob:')) return 'blob';
    if (url.startsWith('data:')) {
      const fin = [url.indexOf(';'), url.indexOf(',')].filter((n) => n > 0);
      return url.slice(0, fin.length ? Math.min(...fin) : 15);
    }
    try {
      const host = new URL(url, document.baseURI).hostname;
      if (/(^|\.)pps\.whatsapp\.net$/.test(host)) return 'foto de perfil (pps.whatsapp.net)';
      if (host === 'web.whatsapp.com') return 'web.whatsapp.com';
      return /(^|\.)(whatsapp\.(net|com)|fbcdn\.net)$/.test(host) ? 'recurso de WhatsApp' : 'otro dominio';
    } catch {
      return 'no válida';
    }
  };
  const tituloIcono = (svg) => {
    const titulo = [...svg.children].find((hijo) => hijo.localName === 'title');
    if (!titulo) return 'ninguno';
    const texto = titulo.textContent.trim();
    if (/^wds-ic-[a-z0-9-]+$/.test(texto)) return texto;
    if (texto.length <= 40 && /^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(texto)) return `${texto} (nombre de icono)`;
    return `otro título (${texto.length})`;
  };
  const clasesSemanticas = (elemento) =>
    [...elemento.classList].filter((c) => /^[a-z]+(-[a-z]+)+$/.test(c)).map((c) => `.${c}`).join('');
  const describir = (elemento) => {
    const partes = [elemento.localName + clasesSemanticas(elemento)];
    const id = elemento.getAttribute('id');
    if (id !== null) partes.push(`#${seguro(id) ? id : limpiar(id)}`);
    for (const atributo of ['role', 'data-testid', 'data-icon', 'tabindex', 'dir', 'aria-selected', 'aria-rowindex', 'aria-colindex']) {
      const valor = elemento.getAttribute(atributo);
      if (valor !== null) partes.push(`[${atributo}=${atributo === 'data-testid' ? limpiar(valor) : valor}]`);
    }
    for (const atributo of ['data-id', 'aria-label', 'title', 'alt', 'href', 'src', 'style']) {
      if (elemento.hasAttribute(atributo)) partes.push(`[${atributo}]`);
    }
    for (const atributo of elemento.getAttributeNames()) if (atributo.startsWith('data-veilix-')) partes.push(`[${atributo}]`);
    if (elemento.localName === 'svg') partes.push(` título=${tituloIcono(elemento)}`);
    if (elemento.localName === 'img') partes.push(` origen=${tipoOrigen(elemento.currentSrc || elemento.getAttribute('src'))}`);
    const texto = textoPropio(elemento);
    if (texto) partes.push(` ${describirTexto(texto)}`);
    return partes.join('');
  };
  const filtroEn = (elemento) => {
    for (let actual = elemento, niveles = 0; actual; actual = actual.parentElement, niveles++) {
      const filtro = getComputedStyle(actual).filter;
      if (filtro !== 'none') return niveles === 0 ? `propio ${filtro}` : `antecesor (${niveles} arriba) ${filtro}`;
    }
    return 'NO difuminado';
  };
  const visible = (e) => {
    const c = e.getBoundingClientRect();
    return c.width > 0 && c.height > 0 && c.bottom > 0 && c.top < window.innerHeight && c.right > 0 && c.left < window.innerWidth;
  };
  const cadena = (elemento) => {
    const pasos = [];
    for (let actual = elemento.parentElement; actual && actual !== document.body && pasos.length < MAXIMO_ANTECESORES; actual = actual.parentElement) {
      pasos.push(describir(actual));
    }
    return pasos;
  };

  // 1) Contexto.
  const panelLista = document.querySelector('#pane-side');
  const FILA = ':is([role="listitem"], [role="row"])';
  const contexto = {
    version: 'diagnóstico de «Archivados», para 0.1.9',
    estilosDeVeilix: [...document.querySelectorAll('style[data-veilix-estilo]')].map((e) => e.getAttribute('data-veilix-estilo')).join(', ') || 'ninguno',
    intensidad: document.querySelector('style[data-veilix-intensidad]') ? 'hoja presente' : 'sin hoja',
    paneSideExiste: Boolean(panelLista),
    paneSideVisible: panelLista ? visible(panelLista) : false,
    filasVisiblesEnPaneSide: panelLista ? [...panelLista.querySelectorAll(FILA)].filter(visible).length : 0,
    hayConversacion: Boolean(document.querySelector('#main')),
    cursorSobreLaLista: false,
  };

  // 2) Filas fuera de #pane-side y de #main.
  const filas = [...document.querySelectorAll(FILA)]
    .filter((f) => visible(f) && !f.closest('#pane-side, #main') && !f.parentElement?.closest(FILA))
    .slice(0, MAXIMO_FILAS);
  const filasInforme = filas.map((fila, i) => {
    const textos = [];
    for (const e of fila.querySelectorAll('*')) {
      if (e.closest('svg')) continue;
      const texto = textoPropio(e);
      if (!texto) continue;
      textos.push({
        elemento: describir(e),
        dentroDeSpanTitle: e.closest('span[title]') !== null && fila.contains(e.closest('span[title]')),
        filtro: filtroEn(e),
      });
    }
    const imagenes = [...fila.querySelectorAll('img, svg')]
      .filter((e) => !e.parentElement?.closest('svg') && e.getBoundingClientRect().width >= 16)
      .map((e) => ({ elemento: describir(e), tamano: `${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`, filtro: filtroEn(e) }));
    const lineas = [];
    const recorrer = (elemento, nivel) => {
      if (lineas.length >= MAXIMO_NODOS) return;
      lineas.push(`${'  '.repeat(nivel)}${describir(elemento)} · ${filtroEn(elemento) === 'NO difuminado' ? 'visible' : 'difuminado'}`);
      if (elemento.localName === 'svg') return;
      for (const hijo of elemento.children) recorrer(hijo, nivel + 1);
    };
    recorrer(fila, 0);
    return {
      id: `F${i + 1}`,
      fila: describir(fila),
      spansConTitle: fila.querySelectorAll('span[title]').length,
      spansConDir: fila.querySelectorAll('span[dir]').length,
      textos,
      imagenes,
      cadena: cadena(fila),
      esqueleto: lineas.join('\n'),
    };
  });

  // 3) Contenedor común de las filas.
  let contenedor = filas[0]?.parentElement ?? null;
  while (contenedor && !filas.every((f) => contenedor.contains(f))) contenedor = contenedor.parentElement;
  const idsEnCadena = [];
  const testIdsEnCadena = [];
  for (let actual = contenedor; actual && actual !== document.body; actual = actual.parentElement) {
    const id = actual.getAttribute('id');
    if (id) idsEnCadena.push(seguro(id) ? id : limpiar(id));
    const testId = actual.getAttribute('data-testid');
    if (testId) testIdsEnCadena.push(limpiar(testId));
  }
  if (contenedor) contexto.cursorSobreLaLista = contenedor.matches(':hover');

  // 4) Variantes de selector, con sus coincidencias visibles en todo el documento.
  const medir = (selector) => {
    try {
      const todos = [...document.querySelectorAll(selector)].filter(visible);
      return { coincidencias: todos.length, filasDeArchivados: todos.filter((e) => filas.includes(e)).length, otras: todos.filter((e) => !filas.includes(e)).length };
    } catch {
      return { coincidencias: 'selector no válido' };
    }
  };
  const variantes = [{ id: 'A1', descripcion: 'toda fila fuera de #pane-side y #main', selector: `${FILA}:not(#pane-side *, #main *)` }];
  const primerId = (() => {
    for (let actual = contenedor; actual && actual !== document.body; actual = actual.parentElement) {
      const id = actual.getAttribute('id');
      if (seguro(id)) return id;
    }
    return null;
  })();
  if (primerId) variantes.push({ id: 'A2', descripcion: 'filas bajo el id más cercano del contenedor', selector: `#${primerId} ${FILA}` });
  const primerTestId = (() => {
    for (let actual = contenedor; actual && actual !== document.body; actual = actual.parentElement) {
      const testId = actual.getAttribute('data-testid');
      if (seguro(testId)) return testId;
    }
    return null;
  })();
  if (primerTestId) variantes.push({ id: 'A3', descripcion: 'filas bajo el data-testid más cercano del contenedor', selector: `[data-testid="${primerTestId}"] ${FILA}` });
  if (contenedor?.getAttribute('role')) variantes.push({ id: 'A4', descripcion: 'filas bajo un contenedor con el mismo role', selector: `[role="${contenedor.getAttribute('role')}"]:not(#pane-side *) > ${FILA}` });
  const filasVariantes = variantes.map((v) => ({ ...v, ...medir(v.selector) }));

  const informe = {
    resumen: {
      ...contexto,
      filasFueraDePaneSide: filas.length,
      textosSinDifuminar: filasInforme.reduce((n, f) => n + f.textos.filter((t) => t.filtro === 'NO difuminado' && !/GENÉRICO=|PARECE-HORA|PARECE-FECHA|PARECE-CONTADOR/.test(t.elemento)).length, 0),
    },
    contenedor: contenedor ? { elemento: describir(contenedor), filasHijasDirectas: filas.filter((f) => f.parentElement === contenedor).length, ids: idsEnCadena, testIds: testIdsEnCadena, cadena: cadena(contenedor).slice(0, 8) } : null,
    variantes: filasVariantes,
    filas: filasInforme,
  };
  const texto = JSON.stringify(informe, null, 2);
  console.log('Veilix · «Archivados» (RF-01, RF-02 y RF-03): resumen.');
  console.table([informe.resumen]);
  console.table(filasVariantes);
  if (filas.length === 0) console.log('Veilix · no se encontró ninguna fila fuera de #pane-side. Comprueba que «Archivados» está abierto y tiene chats a la vista.');
  console.log(`Veilix · resumen (JSON):\n${texto}`);
  let copiado = false;
  try {
    if (typeof copy === 'function') {
      copy(texto);
      copiado = true;
    }
  } catch {
    copiado = false;
  }

  // 5) Contornos temporales.
  document.querySelectorAll(`style[${ATRIBUTO_MARCA}-estilo]`).forEach((e) => e.remove());
  document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  const hoja = document.createElement('style');
  hoja.setAttribute(`${ATRIBUTO_MARCA}-estilo`, '');
  hoja.textContent = [
    `[${ATRIBUTO_MARCA}^="F"] { outline: 3px solid #f80 !important; outline-offset: -3px !important; }`,
    `[${ATRIBUTO_MARCA}="L"] { outline: 3px solid #29f !important; outline-offset: 2px !important; }`,
  ].join('\n');
  document.head.append(hoja);
  filas.forEach((f, i) => f.setAttribute(ATRIBUTO_MARCA, `F${i + 1}`));
  contenedor?.setAttribute(ATRIBUTO_MARCA, 'L');
  setTimeout(() => {
    hoja.remove();
    document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  }, DURACION_MARCAS);
  console.log(
    `Veilix · ${copiado ? 'el resumen ya está copiado en el portapapeles: pégalo directamente' : 'copia el resumen con el botón «Copiar» de la consola'}. ` +
      'Los contornos (naranja: filas F#; azul: la lista L) se retiran solos en 60 segundos. Cuenta con palabras si el naranja rodea cada chat archivado, sin capturas.',
  );
})();
