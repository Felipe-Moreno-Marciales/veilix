/* global document, getComputedStyle, console, Node, setTimeout, copy -- fragmento para la consola del navegador */
/**
 * Diagnóstico ANONIMIZADO de «Info. del contacto» de una cuenta de empresa
 * (RF-01). El 28 de diciembre de 2026, el propietario mostró en Chrome que en
 * una cuenta de empresa verificada quedan visibles el nombre, el teléfono, la
 * descripción y el correo, con la foto y las miniaturas ya difuminadas. El
 * diagnóstico real confirmó que ese panel usa `data-testid` propios, que
 * `0.1.10` difumina. Sirve también para empresas con dirección, horario o
 * sitio web, que siguen sin evidencia.
 *
 * Qué muestra:
 * - La raíz del panel y sus `data-testid` (anonimizados), con su número.
 * - Cada texto del panel (T#), con su tipo (nombre, teléfono, correo, sitio
 *   web, contador, otro), las reglas de Veilix que lo alcanzan y su filtro.
 * - De cada texto no genérico: su cadena de antecesores hasta el panel, los
 *   `data-testid` de los hermanos de cada nivel y las variantes de selector,
 *   con los T# que alcanzaría cada una, para medir colisiones.
 * - Durante 60 segundos, un contorno en cada texto no genérico (magenta:
 *   nombre; naranja: teléfono; verde: correo y sitio web; azul: los demás).
 *   Después se retiran solos. El resumen se copia al portapapeles si la
 *   consola lo permite.
 *
 * Uso: con RF-01 activada, abre «Info. del contacto» de la empresa, deja el
 * cursor sobre la lista de chats, no pulses ninguna tecla, abre la consola
 * (F12), pega este archivo completo y pulsa Intro.
 *
 * Privacidad:
 * - No modifica el contenido de la página, no descarga nada ni hace
 *   peticiones. Solo añade, durante 60 segundos, un `<style>` y atributos
 *   `data-diagnostico-veilix-*` para los contornos, y los retira.
 * - No muestra nombres, teléfonos, correos, descripciones, `data-id`, `id`,
 *   `title`, `aria-label`, `alt` ni direcciones. Solo se muestran tal cual los
 *   textos genéricos de la interfaz de una lista cerrada; del resto, la
 *   longitud y su forma. Los `data-testid` se anonimizan. Revisa el resultado
 *   antes de compartirlo.
 */
(() => {
  const DURACION_MARCAS = 60_000;
  const ATRIBUTO_MARCA = 'data-diagnostico-veilix-empresa';
  const MAXIMO_TEXTOS = 60;
  const MAXIMO_CANDIDATOS = 16;

  /** `data-testid` anonimizado: números como «#», nada tras «@» ni tras `list-item-`, y «…» en fragmentos con mayúsculas o muy largos. */
  const limpiarTestId = (valor) =>
    valor
      .replace(/^(list-item-).+$/, '$1…')
      .replace(/@.*$/, '@…')
      .replace(/[^-_.:@…\s]*[A-Z][^-_.:@…\s]*|[^-_.:@…\s]{25,}/g, '…')
      .replace(/\d+/g, '#');
  /** Textos genéricos de la interfaz (español e inglés), sin el punto final. Cualquier otro se anonimiza. */
  const GENERICOS = new Set([
    'info. del contacto', 'información del contacto', 'info. de la empresa', 'info. de empresa', 'añadir', 'compartir', 'buscar', 'llamar', 'audio', 'video', 'vídeo', 'cerrar', 'editar',
    'leer más', 'ver todo', 'ver todos', 'esta es una cuenta de empresa', 'cuenta de empresa', 'cuenta de empresa oficial', 'añade notas sobre tu cliente', 'info', 'número de teléfono',
    'info. y número de teléfono', 'bloquear a', 'reportar empresa', 'exportar chat', 'archivos, enlaces y documentos', 'mensajes destacados', 'silenciar notificaciones', 'mensajes temporales', 'privacidad avanzada del chat', 'cifrado', 'desactivado', 'desactivados',
    'activado', 'activados', 'añadir a favoritos', 'añadir a la lista', 'vaciar chat', 'eliminar chat', 'catálogo', 'horario', 'abierto', 'cerrado', 'abierto ahora', 'grupos en común',
    'contact info', 'business info', 'add', 'share', 'search', 'call', 'close', 'edit', 'read more', 'see all', 'view all', 'this is a business account', 'business account', 'official business account',
    'add notes about your customer', 'about', 'phone number', 'media, links and docs', 'media, links, and docs', 'starred messages', 'mute notifications', 'disappearing messages',
    'advanced chat privacy', 'encryption', 'off', 'on', 'add to favorites', 'add to favourites', 'add to list', 'clear chat', 'delete chat', 'catalog', 'catalogue', 'business hours', 'open', 'closed',
    'open now', 'groups in common', '·',
  ]);

  const normalizar = (texto) => texto.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  const textoPropio = (elemento) =>
    normalizar(
      [...elemento.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join(''),
    );
  const tipoDe = (texto) => {
    if (GENERICOS.has(texto.toLowerCase().replace(/\.$/, ''))) return 'genérico';
    if (/^\S+@\S+\.\S+$/.test(texto)) return 'correo';
    if (/^(https?:\/\/|www\.)\S+$|^[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(texto) && /[a-z]{2}/i.test(texto)) return 'sitio web';
    if (/^\+?[\d\s().-]{7,}$/.test(texto) && texto.replace(/\D/g, '').length >= 6) return 'teléfono';
    if (/^[\d.,]{1,7}$/.test(texto)) return 'contador';
    return 'otro';
  };
  const describirTexto = (texto) => {
    const tipo = tipoDe(texto);
    return tipo === 'genérico' ? `GENÉRICO=«${texto}»` : `texto(${texto.length}, ${tipo}${/^[@~]/.test(texto) ? `, empieza por «${texto[0]}»` : ''})`;
  };
  const describir = (elemento) => {
    const clases = [...elemento.classList].filter((c) => /^(selectable|copyable)-(text|area)$/.test(c)).map((c) => `.${c}`);
    const partes = [elemento.localName, ...clases];
    for (const atributo of ['role', 'data-testid', 'tabindex', 'dir', 'contenteditable']) {
      const valor = elemento.getAttribute(atributo);
      if (valor !== null) partes.push(`[${atributo}=${atributo === 'data-testid' ? limpiarTestId(valor) : valor}]`);
    }
    for (const atributo of ['data-id', 'aria-label', 'title', 'alt', 'href', 'src', 'style']) if (elemento.hasAttribute(atributo)) partes.push(`[${atributo}]`);
    const esquema = /^(mailto|tel|https?):/i.exec(elemento.getAttribute('href') ?? '')?.[1];
    if (esquema) partes.push(` enlace=${esquema.toLowerCase()}`);
    for (const atributo of elemento.getAttributeNames()) if (atributo.startsWith('data-veilix-')) partes.push(`[${atributo}]`);
    const texto = elemento.closest('svg') ? '' : textoPropio(elemento);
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

  // Mismos selectores que `src/nucleo/difuminado/selectores.ts` (0.1.10).
  const INFO = '[data-testid="drawer-right"] [data-testid="chat-info-drawer"]';
  const REGLAS = [
    ['nombre', `${INFO} [data-testid~="contact-info-subtitle"]`],
    ['usuario', `${INFO} div:has(> div [data-testid~="contact-info-subtitle"]) > div:not(:has([data-testid~="contact-info-subtitle"])) > span[data-testid="selectable-text"][dir="auto"]`],
    ['usuario secundario', `${INFO} [data-testid="contact-info-secondary-title"] > span[data-testid="selectable-text"]`],
    ['descripción', `${INFO} section div:has(> div > div > h2) + div span[data-testid="selectable-text"][dir="auto"]`],
    ['valor', ['section-phone-number', 'section-about'].map((s) => `${INFO} [data-testid="${s}"] + div`).join(', ')],
    ['empresa (0.1.10)', [
      `${INFO} [data-testid="business-top-card-name-title"] span[data-testid="selectable-text"][dir="auto"]`,
      `${INFO} [data-testid="business-top-card-name-title"] + span`,
      `${INFO}:has([data-testid="business-title"]) section > div > div > div > span[data-testid="selectable-text"][dir="auto"]`,
      `${INFO} [data-testid="business-info-email"]`,
      `${INFO} [data-testid="section-about-and-phone-number"] ~ div span[data-testid="selectable-text"][dir="auto"]`,
      `${INFO} [data-testid="li-block"] span[dir="auto"]`,
    ].join(', ')],
    ['galería', `${INFO} [data-testid="media-gallery"]`],
  ];
  const alcanza = (elemento, selector) => {
    try {
      return elemento.closest(selector) !== null;
    } catch {
      return false;
    }
  };
  const reglasDe = (elemento) => REGLAS.filter(([, s]) => alcanza(elemento, s)).map(([n]) => n).join(' + ') || 'NINGUNA';

  const raiz = document.querySelector(INFO) ?? document.querySelector('[data-testid="drawer-right"]');
  if (!raiz) {
    console.warn('Veilix · no se encuentra el panel derecho. Abre «Info. del contacto» de la empresa y vuelve a ejecutar el fragmento.');
    return;
  }
  const visible = (e) => {
    const c = e.getBoundingClientRect();
    return c.width > 0 && c.height > 0;
  };

  // 1) Textos del panel y candidatos (los que no son genéricos ni contadores).
  const textos = [...raiz.querySelectorAll('*')].filter((e) => !e.closest('svg, style, script') && textoPropio(e) && visible(e)).slice(0, MAXIMO_TEXTOS);
  const idTexto = new Map(textos.map((e, i) => [e, `T${i + 1}`]));
  const letra = (e) => Number.parseFloat(getComputedStyle(e).fontSize);
  const personales = textos.filter((e) => !['genérico', 'contador'].includes(tipoDe(textoPropio(e))) && !e.closest('[data-testid="media-gallery"]'));
  const nombre = [...personales].sort((a, b) => letra(b) - letra(a))[0];
  const claseDe = (e) => (e === nombre ? 'nombre (la letra más grande)' : tipoDe(textoPropio(e)));

  // 2) Cadena y variantes de selector de cada candidato.
  const testIdsDe = (elementos) => elementos.map((e) => e.getAttribute('data-testid')).filter(Boolean).map(limpiarTestId).join(', ');
  const cadena = (elemento) => {
    const pasos = [];
    for (let actual = elemento, n = 0; actual && n <= 18; actual = actual.parentElement, n++) {
      const hermanos = actual.parentElement ? [...actual.parentElement.children] : [actual];
      const cercanos = testIdsDe(hermanos.filter((h) => h !== actual));
      pasos.push(`${n === 0 ? '·' : `↑${n}`} ${describir(actual)} · hijo ${hermanos.indexOf(actual) + 1}/${hermanos.length}${cercanos ? ` · hermanos: ${cercanos}` : ''}`);
      if (actual === raiz) break;
    }
    return pasos;
  };
  const medir = (selector) => {
    try {
      const elementos = [...document.querySelectorAll(selector)];
      return {
        elementos: elementos.length,
        textosAlcanzados: textos.filter((e) => e.closest(selector)).map((e) => idTexto.get(e)).join(', ') || 'ninguno',
        contieneControles: elementos.some((e) => e.matches('button, [role="button"]') || e.querySelector('button, [role="button"], input')) ? 'SÍ' : 'no',
      };
    } catch {
      return { elementos: 'selector no válido' };
    }
  };
  const seguro = (valor) => limpiarTestId(valor) === valor && !/["\\]/.test(valor);
  const variantesDe = (elemento) => {
    const variantes = new Set();
    const dir = elemento.closest('[dir="auto"]');
    for (let actual = elemento; actual && actual !== raiz; actual = actual.parentElement) {
      const testId = actual.getAttribute('data-testid');
      if (testId && seguro(testId)) {
        variantes.add(`${INFO} [data-testid="${testId}"]`);
        if (dir && dir !== actual && actual.contains(dir)) variantes.add(`${INFO} [data-testid="${testId}"] ${dir.localName}[dir="auto"]`);
      }
      const previo = actual.previousElementSibling?.getAttribute('data-testid');
      if (previo && seguro(previo)) variantes.add(`${INFO} [data-testid="${previo}"] + ${actual.localName}`);
    }
    return [...variantes].map((selector) => ({ selector, ...medir(selector) }));
  };
  const candidatos = personales.slice(0, MAXIMO_CANDIDATOS).map((e) => ({
    texto: idTexto.get(e),
    tipo: claseDe(e),
    reglas: reglasDe(e),
    filtro: filtroEn(e),
    cadena: cadena(e),
    variantes: variantesDe(e),
  }));

  const testIds = {};
  for (const e of raiz.querySelectorAll('[data-testid]')) {
    const v = limpiarTestId(e.getAttribute('data-testid'));
    testIds[v] = (testIds[v] ?? 0) + 1;
  }
  const informe = {
    version: 'diagnóstico de «Info. del contacto» de una empresa, para 0.1.10',
    rf01Activa: Boolean(document.querySelector('style[data-veilix-estilo="nombres"]')),
    esChatInfoDrawer: raiz.matches(INFO),
    cursorSobreElPanel: raiz.matches(':hover'),
    raiz: describir(raiz),
    testIds,
    textos: textos.map((e) => ({
      id: idTexto.get(e),
      elemento: describir(e),
      tipo: personales.includes(e) ? claseDe(e) : tipoDe(textoPropio(e)),
      letra: getComputedStyle(e).fontSize,
      control: e.closest('button, [role="button"], a') ? 'sí' : 'no',
      reglas: reglasDe(e),
      filtro: filtroEn(e),
    })),
    generales: ['[data-testid~="selectable-text"]', '[data-testid~="selectable-text"][dir="auto"]', 'a[href]', 'a[href^="mailto:"]', 'section span[dir="auto"]', '[data-testid*="business"]'].map((s) => ({
      selector: `${INFO} ${s}`,
      ...medir(`${INFO} ${s}`),
    })),
    candidatos,
  };
  const texto = JSON.stringify(informe, null, 1);
  console.table(informe.textos);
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
  hoja.textContent = [['nombre', '#f0f'], ['telefono', '#f80'], ['enlace', '#0b4'], ['otro', '#29f']]
    .map(([id, color]) => `[${ATRIBUTO_MARCA}="${id}"] { outline: 3px solid ${color} !important; outline-offset: 2px !important; }`)
    .join('\n');
  document.head.append(hoja);
  const marcaDe = (e) => (e === nombre ? 'nombre' : ({ teléfono: 'telefono', correo: 'enlace', 'sitio web': 'enlace' })[tipoDe(textoPropio(e))] ?? 'otro');
  for (const e of personales) e.setAttribute(ATRIBUTO_MARCA, marcaDe(e));
  setTimeout(() => {
    hoja.remove();
    document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  }, DURACION_MARCAS);
  console.log(
    `Veilix · ${copiado ? 'el resumen ya está copiado en el portapapeles: pégalo directamente' : 'copia el resumen con el botón «Copiar» de la consola'}. ` +
      'Los contornos (magenta: nombre; naranja: teléfono; verde: correo y web; azul: otros datos) se retiran solos en 60 segundos.',
  );
})();
