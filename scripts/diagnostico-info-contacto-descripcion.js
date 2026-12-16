/* global document, getComputedStyle, console, URL, Node, setTimeout, copy -- fragmento para la consola del navegador */
/**
 * Diagnóstico ANONIMIZADO y focalizado de la descripción («Info.») del panel
 * «Info. del contacto» de WhatsApp Web (RF-01). Con 0.1.8-beta.0, en un
 * contacto la descripción sigue visible: `VALOR_INFO_CONTACTO` la busca en el
 * `div` hermano de `[data-testid="section-about"]` (estructura de
 * 0.1.2-beta.12), y en ese contacto no hay ningún `section-about`.
 *
 * Qué muestra:
 * - Cada etiqueta de sección del panel (E#: «Info.», «Número de teléfono» y
 *   equivalentes), con su cadena de antecesores hasta el panel y el bloque del
 *   valor: el primer hermano siguiente, subiendo desde la etiqueta, que
 *   contiene texto. El teléfono sirve de referencia, porque sí se difumina.
 * - De cada valor (V#): su posición respecto a la etiqueta (nivel y
 *   antecesor), sus textos (solo longitud y forma), cuántos emojis o imágenes
 *   lleva, sus `data-testid`, las reglas de RF-01 que lo alcanzan, dónde está
 *   el filtro y las variantes de selector D1 a D4, con sus coincidencias en
 *   todo el panel para medir colisiones.
 * - Durante 60 segundos, un contorno naranja en cada etiqueta (E#) y uno
 *   verde en cada valor (V#). Después se retira solo.
 * - El resumen se copia al portapapeles (si la consola lo permite), para que
 *   no se acorte al copiarlo.
 *
 * Uso: con RF-01 activada, abre «Info. del contacto» del contacto cuya
 * descripción se ve, deja el cursor sobre la lista de chats, no pulses ninguna
 * tecla, abre la consola (F12), pega este archivo completo y pulsa Intro.
 *
 * Privacidad:
 * - No modifica el contenido de la página, no descarga nada ni hace
 *   peticiones. Solo añade, durante 60 segundos, un `<style>` y atributos
 *   `data-diagnostico-veilix-*` para los contornos, y los retira.
 * - No muestra nombres, usuarios, teléfonos, descripciones, direcciones,
 *   `data-id`, `title`, `aria-label` ni `alt`. Solo se muestran tal cual los
 *   textos genéricos de la interfaz de una lista cerrada; del resto, la
 *   longitud y su forma. Los `data-testid` se anonimizan. Revisa el resultado
 *   antes de compartirlo.
 */
(() => {
  const DURACION_MARCAS = 60_000;
  const ATRIBUTO_MARCA = 'data-diagnostico-veilix-descripcion';
  /** Etiquetas de sección cuyo valor es un dato personal (español e inglés). */
  const ETIQUETA = /^(info\.?|información|acerca de|descripción|número de teléfono|teléfono|about|description|phone number|phone)$/i;
  const ES_TELEFONO = /^(número de teléfono|teléfono|phone number|phone)$/i;

  /**
   * `data-testid` anonimizado: números como «#», nada tras «@» ni tras `list-item-`, y «…» en lugar de
   * cualquier fragmento con mayúsculas o de más de 24 caracteres.
   */
  const limpiarTestId = (valor) =>
    valor
      .replace(/^(list-item-).+$/, '$1…')
      .replace(/@.*$/, '@…')
      .replace(/[^-_.:@…\s]*[A-Z][^-_.:@…\s]*|[^-_.:@…\s]{25,}/g, '…')
      .replace(/\d+/g, '#');
  const TITULO = /^(info\.? del contacto|informaci[oó]n del contacto|info\.? de (la )?empresa|informaci[oó]n de (la )?empresa|contact info|business info)$/i;
  /** Textos genéricos de la interfaz que se muestran tal cual (español e inglés). Cualquier otro se anonimiza. */
  const GENERICOS = new Set([
    'info. del contacto', 'información del contacto', 'info. de empresa', 'info. de la empresa', 'contact info', 'business info',
    'número de teléfono', 'teléfono', 'info.', 'info', 'información', 'acerca de', 'llamar', 'video', 'vídeo', 'buscar', 'audio', 'voz',
    'notas', 'editar', 'cerrar', 'ver todo', 'ver todos', 'archivos, enlaces y documentos', 'multimedia, enlaces y documentos',
    'mensajes destacados', 'silenciar notificaciones', 'mensajes temporales', 'chat limitado', 'privacidad avanzada del chat', 'cifrado',
    'desactivado', 'desactivados', 'activado', 'activados', 'grupos en común', 'añadir a favoritos', 'bloquear', 'reportar', 'eliminar chat',
    'gif', 'foto', 'vídeo', 'documento', 'enlace', 'audio', 'sticker',
    'phone number', 'phone', 'about', 'call', 'search', 'notes', 'edit', 'close', 'see all', 'view all', 'media, links and docs', 'media, links, and docs',
    'starred messages', 'mute notifications', 'disappearing messages', 'advanced chat privacy', 'encryption', 'off', 'on', 'groups in common',
    'photo', 'document', 'link',
  ]);

  const normalizar = (texto) => texto.replace(/[‎‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
  const textoPropio = (elemento) =>
    normalizar(
      [...elemento.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join(''),
    );
  const esGenerico = (texto) => GENERICOS.has(texto.toLowerCase()) || TITULO.test(texto);
  const describirTexto = (texto) => {
    if (esGenerico(texto)) return `GENÉRICO=«${texto}»`;
    const partes = [`texto(${texto.length})`];
    if (/^[@~]/.test(texto)) partes.push(`EMPIEZA-POR-«${texto[0]}»`);
    if (/^\+?[\d\s().-]{7,}$/.test(texto) && /\d{6,}/.test(texto.replace(/\D/g, ''))) partes.push('PARECE-TELÉFONO');
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(texto)) partes.push('PARECE-DURACIÓN');
    if (/^\d{1,5}$/.test(texto)) partes.push('PARECE-CONTADOR');
    if (/\p{Extended_Pictographic}/u.test(texto)) partes.push('CON-EMOJI');
    return partes.join(' ');
  };

  const tipoOrigen = (url) => {
    if (!url) return 'sin origen';
    if (url.startsWith('blob:')) return 'blob';
    if (url.startsWith('data:')) {
      const fin = [url.indexOf(';'), url.indexOf(',')].filter((n) => n > 0);
      return url.slice(0, Math.min(fin.length ? Math.min(...fin) : 15, 24));
    }
    try {
      const host = new URL(url, document.baseURI).hostname;
      if (/(^|\.)pps\.whatsapp\.net$/.test(host)) return 'foto de perfil (pps.whatsapp.net)';
      if (/(^|\.)mmg\.whatsapp\.net$/.test(host)) return 'multimedia de WhatsApp (mmg.whatsapp.net)';
      return /(^|\.)(whatsapp\.(net|com)|fbcdn\.net)$/.test(host) ? 'recurso de WhatsApp' : 'otro dominio';
    } catch {
      return 'no válida';
    }
  };
  const tipoImagenCss = (valor) => {
    if (!valor || valor === 'none' || valor === 'normal' || valor === '""') return null;
    if (/gradient\(/.test(valor) && !/url\(/.test(valor)) return 'degradado';
    const url = /url\(["']?([^"')]+)/.exec(valor)?.[1];
    return url ? tipoOrigen(url) : null;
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
    for (const atributo of ['role', 'data-testid', 'data-icon', 'tabindex', 'dir', 'type', 'draggable', 'data-animate-drawer']) {
      const valor = elemento.getAttribute(atributo);
      if (valor !== null) partes.push(`[${atributo}=${atributo === 'data-testid' ? limpiarTestId(valor) : valor}]`);
    }
    for (const atributo of ['data-id', 'aria-label', 'title', 'alt', 'href', 'src', 'srcset', 'style']) {
      if (elemento.hasAttribute(atributo)) partes.push(`[${atributo}]`);
    }
    for (const atributo of elemento.getAttributeNames()) {
      if (atributo.startsWith('data-veilix-')) partes.push(`[${atributo}]`);
    }
    if (elemento.localName === 'svg') partes.push(` título=${tituloIcono(elemento)}`);
    if (elemento.localName === 'img') partes.push(` origen=${tipoOrigen(elemento.currentSrc || elemento.getAttribute('src'))}`);
    if (elemento.localName === 'video') partes.push(` origen=${tipoOrigen(elemento.currentSrc || elemento.getAttribute('src'))} póster=${tipoOrigen(elemento.getAttribute('poster'))}`);
    const fondo = tipoImagenCss(getComputedStyle(elemento).backgroundImage);
    if (fondo) partes.push(` fondo=${fondo}`);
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
  const coincide = (elemento, selector) => {
    try {
      return elemento.closest(selector) !== null;
    } catch {
      return false;
    }
  };
  const todos = (raiz, selector) => {
    try {
      return [...raiz.querySelectorAll(selector)];
    } catch {
      return [];
    }
  };


  // Mismos selectores que `src/nucleo/difuminado/selectores.ts` (0.1.8-beta.0).
  const INFO = '[data-testid="drawer-right"] [data-testid="chat-info-drawer"]';
  const VALOR = ['section-phone-number', 'section-about'].map((s) => `${INFO} [data-testid="${s}"] + div`).join(', ');
  const TEXTO_VALOR = `span:not(:is(${VALOR}) span span):not(:is(${VALOR}) :is(button, [role="button"]), :is(${VALOR}) :is(button, [role="button"]) *)`;
  const REGLAS = [
    ['RF-01 valor (bloque)', VALOR],
    ['RF-01 valor (texto)', `:is(${VALOR}) :is(${TEXTO_VALOR})`],
    ['RF-01 nombre', `${INFO} [data-testid~="contact-info-subtitle"]`],
    ['RF-01 usuario', `${INFO} [data-testid="contact-info-secondary-title"] > span[data-testid="selectable-text"]`],
  ];
  const reglasDe = (elemento) => REGLAS.filter(([, s]) => coincide(elemento, s)).map(([n]) => n).join(' + ') || 'NINGUNA';

  const raiz = document.querySelector(INFO);
  if (!raiz) {
    console.warn('Veilix · no se encuentra «Info. del contacto» (drawer-right › chat-info-drawer). Ábrelo y vuelve a ejecutar el fragmento.');
    return;
  }
  const indice = (e) => (e.parentElement ? `${[...e.parentElement.children].indexOf(e) + 1}/${e.parentElement.children.length}` : '—');
  const cadena = (elemento, tope, maximo = 14) => {
    const filas = [];
    for (let actual = elemento, n = 0; actual && n <= maximo; actual = actual.parentElement, n++) {
      filas.push(`${n === 0 ? '·' : `↑${n}`} ${describir(actual)} · hijo ${indice(actual)}`);
      if (actual === tope) break;
    }
    return filas;
  };
  const tieneTextoPersonal = (e) =>
    [...e.querySelectorAll('*'), e].some((x) => {
      const t = textoPropio(x);
      return t && !esGenerico(t);
    }) || e.querySelector('img') !== null;
  const textosDe = (bloque) =>
    [...bloque.querySelectorAll('*')].filter((x) => textoPropio(x) && !esGenerico(textoPropio(x)));
  const testIds = (bloque) => {
    const cuenta = {};
    for (const x of [bloque, ...bloque.querySelectorAll('[data-testid]')]) {
      const v = x.getAttribute('data-testid');
      if (v) cuenta[limpiarTestId(v)] = (cuenta[limpiarTestId(v)] ?? 0) + 1;
    }
    return cuenta;
  };

  // 1) Etiquetas y su valor.
  const etiquetas = [...raiz.querySelectorAll('*')].filter((e) => ETIQUETA.test(textoPropio(e)) && !e.closest('button, [role="button"]'));
  const valores = [];
  const filasEtiquetas = etiquetas.map((etiqueta, i) => {
    const id = `E${i + 1}`;
    let valor = null;
    let nivel = 0;
    let antecesor = null;
    for (let actual = etiqueta; actual && actual !== raiz && nivel <= 8; actual = actual.parentElement, nivel++) {
      for (let h = actual.nextElementSibling; h; h = h.nextElementSibling) {
        if (ETIQUETA.test(textoPropio(h)) || [...h.querySelectorAll('*')].some((x) => ETIQUETA.test(textoPropio(x)))) break;
        if (tieneTextoPersonal(h)) {
          valor = h;
          break;
        }
      }
      if (valor) {
        antecesor = actual;
        break;
      }
    }
    const fila = {
      id,
      etiqueta: describir(etiqueta),
      esTelefono: ES_TELEFONO.test(textoPropio(etiqueta)) ? 'sí (referencia)' : 'no',
      seccionConTestId: describir(etiqueta.closest('[data-testid]') ?? raiz),
      cadena: cadena(etiqueta, raiz),
      valor: valor ? `V${valores.length + 1}` : 'NINGUNO',
      _e: etiqueta,
    };
    if (valor) {
      const textos = textosDe(valor);
      valores.push({
        id: `V${valores.length + 1}`,
        deLaEtiqueta: id,
        bloque: describir(valor),
        hermanoDe: `${describir(antecesor)} (${nivel} niveles sobre la etiqueta)`,
        padreComun: describir(antecesor.parentElement),
        testIdsDelBloque: testIds(valor),
        textos: textos.map((t) => `${describir(t)} · ${reglasDe(t)} · ${filtroEn(t)}`),
        imagenes: valor.querySelectorAll('img').length,
        dentroDeControl: valor.closest('button, [role="button"]') ? 'sí' : 'no',
        contieneControles: valor.querySelector('button, [role="button"], input') ? 'sí' : 'no',
        reglasDelBloque: reglasDe(valor),
        filtro: textos[0] ? filtroEn(textos[0]) : filtroEn(valor),
        cadenaDelPrimerTexto: textos[0] ? cadena(textos[0], valor, 8) : [],
        _e: valor,
        _antecesor: antecesor,
      });
    }
    return fila;
  });

  // 2) Variantes de selector para el bloque del valor, medidas en todo el panel.
  const sinTelefono = valores.filter((v) => filasEtiquetas.find((f) => f.id === v.deLaEtiqueta)?.esTelefono === 'no');
  const variantes = [
    ['D1 actual: [section-about] + div', `${INFO} [data-testid="section-about"] + div`],
    ['D2 cualquier [section-…] + div', `${INFO} [data-testid^="section-"] + div`],
    ['D3 cualquier [section-…] + *', `${INFO} [data-testid^="section-"] + *`],
    ['D4 span[selectable-text] con title', `${INFO} span[data-testid="selectable-text"][title]`],
  ].map(([nombre, selector]) => {
    const elegidos = todos(document, selector);
    return {
      variante: nombre,
      coincidencias: elegidos.length,
      contieneValores: valores.filter((v) => elegidos.some((e) => e === v._e || e.contains(v._e) || v._e.contains(e))).map((v) => v.id).join(', ') || 'ninguno',
      contieneDescripcion: sinTelefono.some((v) => elegidos.some((e) => e === v._e || e.contains(v._e) || v._e.contains(e))) ? 'sí' : 'NO',
      contieneControles: elegidos.some((e) => e.matches('button, [role="button"]') || e.querySelector('button, [role="button"], input')) ? 'SÍ' : 'no',
      elementos: elegidos.slice(0, 6).map((e) => describir(e)).join(' | '),
    };
  });

  const sin = (filas) => filas.map((f) => Object.fromEntries(Object.entries(f).filter(([k]) => !k.startsWith('_'))));
  const informe = {
    version: 'diagnóstico de la descripción, para 0.1.8',
    rf01Activa: document.querySelector('style[data-veilix-estilo="nombres"]') ? true : false,
    cursorSobreElPanel: raiz.matches(':hover'),
    raiz: describir(raiz),
    testIdsConSection: Object.fromEntries(Object.entries(testIds(raiz)).filter(([k]) => /section|about|status|descrip|info/i.test(k))),
    etiquetas: sin(filasEtiquetas),
    valores: sin(valores),
    variantes,
  };
  const texto = JSON.stringify(informe, null, 2);
  console.table(sin(filasEtiquetas).map((f) => Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'cadena'))));
  console.table(variantes);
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

  // 3) Contornos temporales.
  document.querySelectorAll(`style[${ATRIBUTO_MARCA}-estilo]`).forEach((e) => e.remove());
  document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  const hoja = document.createElement('style');
  hoja.setAttribute(`${ATRIBUTO_MARCA}-estilo`, '');
  hoja.textContent = [
    `[${ATRIBUTO_MARCA}^="E"] { outline: 3px solid #f80 !important; outline-offset: 2px !important; }`,
    `[${ATRIBUTO_MARCA}^="V"] { outline: 3px solid #0b4 !important; outline-offset: 2px !important; }`,
  ].join('\n');
  document.head.append(hoja);
  for (const f of filasEtiquetas) f._e.setAttribute(ATRIBUTO_MARCA, f.id);
  for (const v of valores) v._e.setAttribute(ATRIBUTO_MARCA, v.id);
  setTimeout(() => {
    hoja.remove();
    document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  }, DURACION_MARCAS);
  console.log(
    `Veilix · ${copiado ? 'el resumen ya está copiado en el portapapeles: pégalo directamente' : 'copia el resumen con el botón «Copiar» de la consola'}. ` +
      'Los contornos (naranja: etiquetas E#; verde: valores V#) se retiran solos en 60 segundos. Cuenta con palabras si el verde rodea exactamente la descripción, sin capturas.',
  );
})();
