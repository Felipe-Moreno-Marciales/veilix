/* global document, getComputedStyle, console, URL, Node, setTimeout, copy -- fragmento para la consola del navegador */
/**
 * Diagnóstico ANONIMIZADO del panel «Info. del grupo» de WhatsApp Web (RF-01).
 * Con 0.1.9, el propietario mostró en Chrome que el nombre del grupo, la línea
 * «Grupo · N miembros» y la descripción quedan visibles, mientras que la foto
 * y la galería de miniaturas sí se difuminan. Las reglas del panel salen de
 * diagnósticos de contactos. El diagnóstico real confirmó que un grupo usa
 * `data-testid` propios, que `0.1.10` difumina.
 *
 * Qué muestra:
 * - La raíz del panel y sus `data-testid` (anonimizados), con su número.
 * - Tres candidatos: N (nombre: igual al del encabezado de la conversación o,
 *   si no, el texto con la letra más grande), M (línea de miembros: un número
 *   seguido de «miembros» o equivalente) y D (descripción: su `data-testid`
 *   confirmado o, si no está, el texto más largo fuera de las filas). De cada
 *   uno: su cadena de antecesores, las reglas de Veilix que lo alcanzan, su
 *   filtro y las variantes de selector.
 * - Cada texto del panel (T#), con su forma, su posición, las reglas que lo
 *   alcanzan y su filtro, también en las primeras filas de participantes.
 * - De cada variante, los T# que alcanzaría, para medir colisiones.
 * - Durante 60 segundos, un contorno magenta en N, naranja en M y verde en D.
 *   Después se retiran solos. El resumen se copia al portapapeles si la
 *   consola lo permite.
 *
 * Uso: con RF-01 activada, abre «Info. del grupo», deja el cursor sobre la
 * lista de chats, no pulses ninguna tecla, abre la consola (F12), pega este
 * archivo completo y pulsa Intro.
 *
 * Privacidad:
 * - No modifica el contenido de la página, no descarga nada ni hace
 *   peticiones. Solo añade, durante 60 segundos, un `<style>` y atributos
 *   `data-diagnostico-veilix-*` para los contornos, y los retira.
 * - No muestra nombres, descripciones, número de miembros, teléfonos,
 *   `data-id`, `id`, `title`, `aria-label`, `alt` ni direcciones. Solo se
 *   muestran tal cual los textos genéricos de la interfaz de una lista cerrada;
 *   del resto, la longitud y su forma. Los `data-testid` se anonimizan. Revisa
 *   el resultado antes de compartirlo.
 */
(() => {
  const DURACION_MARCAS = 60_000;
  const ATRIBUTO_MARCA = 'data-diagnostico-veilix-grupo';
  const MAXIMO_TEXTOS = 60;
  const MAXIMO_FILAS = 4;

  /** `data-testid` anonimizado: números como «#», nada tras «@» ni tras `list-item-`, y «…» en fragmentos con mayúsculas o muy largos. */
  const limpiarTestId = (valor) =>
    valor
      .replace(/^(list-item-).+$/, '$1…')
      .replace(/@.*$/, '@…')
      .replace(/[^-_.:@…\s]*[A-Z][^-_.:@…\s]*|[^-_.:@…\s]{25,}/g, '…')
      .replace(/\d+/g, '#');
  const TITULO = /^(info\.? del (grupo|contacto)|informaci[oó]n del (grupo|contacto)|group info|contact info)$/i;
  const MIEMBROS = /\d[\d.,\s]*(miembros?|participantes?|members?|participants?)/i;
  /** Textos genéricos de la interfaz (español e inglés). Cualquier otro se anonimiza. */
  const GENERICOS = new Set([
    'grupo', 'grupo ·', 'comunidad', 'añadir', 'buscar', 'llamar', 'audio', 'vídeo', 'video', 'cerrar', 'editar', 'leer más', 'ver todo', 'ver todos',
    'archivos, enlaces y documentos', 'multimedia, enlaces y documentos', 'mensajes destacados', 'mensajes conservados', 'silenciar notificaciones',
    'mensajes temporales', 'privacidad avanzada del chat', 'cifrado', 'desactivado', 'desactivados', 'activado', 'activados', 'permisos del grupo',
    'añadir a favoritos', 'eliminar chat', 'vaciar chat', 'salir del grupo', 'reportar grupo', 'admin. del grupo', 'admin.', 'tú', 'descripción', 'descripción del grupo',
    'solo quienes administran el grupo pueden conservar mensajes o dejar de hacerlo.',
    'group', 'group ·', 'community', 'add', 'search', 'call', 'close', 'edit', 'read more', 'see all', 'view all', 'media, links and docs',
    'media, links, and docs', 'starred messages', 'kept messages', 'mute notifications', 'disappearing messages', 'advanced chat privacy', 'encryption',
    'off', 'on', 'group permissions', 'add to favorites', 'add to favourites', 'delete chat', 'clear chat', 'exit group', 'report group', 'group admin', 'admin', 'you', 'description',
    'group description',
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
    if (GENERICOS.has(texto.toLowerCase()) || TITULO.test(texto)) return `GENÉRICO=«${texto}»`;
    const partes = [`texto(${texto.length})`];
    if (MIEMBROS.test(texto)) partes.push('PARECE-MIEMBROS');
    if (/^[@~]/.test(texto)) partes.push(`EMPIEZA-POR-«${texto[0]}»`);
    if (/^\+?[\d\s().-]{7,}$/.test(texto) && /\d{6,}/.test(texto.replace(/\D/g, ''))) partes.push('PARECE-TELÉFONO');
    if (/^[\d.,]{1,7}$/.test(texto)) partes.push('PARECE-CONTADOR');
    if (/\p{Extended_Pictographic}/u.test(texto)) partes.push('CON-EMOJI');
    return partes.join(' ');
  };
  const tipoOrigen = (url) => {
    if (!url) return 'sin origen';
    if (/^(blob|data):/.test(url)) return url.slice(0, 5);
    try {
      return /(^|\.)(whatsapp\.(net|com)|fbcdn\.net)$/.test(new URL(url, document.baseURI).hostname) ? 'recurso de WhatsApp' : 'otro dominio';
    } catch {
      return 'no válida';
    }
  };
  const describir = (elemento) => {
    const clases = [...elemento.classList].filter((c) => /^[a-z]+(-[a-z]+)+$/.test(c)).map((c) => `.${c}`);
    const partes = [elemento.localName, ...clases];
    for (const atributo of ['role', 'data-testid', 'tabindex', 'dir', 'contenteditable']) {
      const valor = elemento.getAttribute(atributo);
      if (valor !== null) partes.push(`[${atributo}=${atributo === 'data-testid' ? limpiarTestId(valor) : valor}]`);
    }
    for (const atributo of ['data-id', 'aria-label', 'title', 'alt', 'href', 'src', 'style']) {
      if (elemento.hasAttribute(atributo)) partes.push(`[${atributo}]`);
    }
    for (const atributo of elemento.getAttributeNames()) if (atributo.startsWith('data-veilix-')) partes.push(`[${atributo}]`);
    if (elemento.localName === 'img') partes.push(` origen=${tipoOrigen(elemento.currentSrc || elemento.getAttribute('src'))}`);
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

  // Mismos selectores que `src/nucleo/difuminado/selectores.ts` (0.1.9).
  const INFO = '[data-testid="drawer-right"] [data-testid="chat-info-drawer"]';
  const VALOR = ['section-phone-number', 'section-about'].map((s) => `${INFO} [data-testid="${s}"] + div`).join(', ');
  const REGLAS = [
    ['nombre', `${INFO} [data-testid~="contact-info-subtitle"]`],
    ['usuario', `${INFO} div:has(> div [data-testid~="contact-info-subtitle"]) > div:not(:has([data-testid~="contact-info-subtitle"])) > span[data-testid="selectable-text"][dir="auto"]`],
    ['usuario secundario', `${INFO} [data-testid="contact-info-secondary-title"] > span[data-testid="selectable-text"]`],
    ['descripción', `${INFO} section div:has(> div > div > h2) + div span[data-testid="selectable-text"][dir="auto"]`],
    ['valor', VALOR],
    ['grupo (0.1.10)', ['~="group-info-drawer-subject-input-read-only"', '="group-info-top-card-subtitle"', '~="group-info-drawer-description-title-input-read-only"'].map((t) => `${INFO} [data-testid${t}]`).join(', ')],
    ['fila de contacto', '[data-veilix-fila-contacto], [data-veilix-nombre-contacto]'],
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
    console.warn('Veilix · no se encuentra el panel derecho. Abre «Info. del grupo» y vuelve a ejecutar el fragmento.');
    return;
  }
  const FILA = '[role="listitem"], [role="row"]';
  const visible = (e) => {
    const c = e.getBoundingClientRect();
    return c.width > 0 && c.height > 0;
  };
  const cadena = (elemento) => {
    const pasos = [];
    for (let actual = elemento, n = 0; actual && n <= 16; actual = actual.parentElement, n++) {
      const hermanos = actual.parentElement ? [...actual.parentElement.children] : [actual];
      pasos.push(`${n === 0 ? '·' : `↑${n}`} ${describir(actual)} · hijo ${hermanos.indexOf(actual) + 1}/${hermanos.length}`);
      if (actual === raiz) break;
    }
    return pasos;
  };

  // 1) Textos del panel: los de fuera de las filas y los de las primeras filas.
  const conTexto = [...raiz.querySelectorAll('*')].filter((e) => !e.closest('svg, style, script') && textoPropio(e) && visible(e));
  // Solo filas con texto: las miniaturas de la galería también son `listitem`.
  const filas = [...raiz.querySelectorAll(FILA)].filter((f) => visible(f) && !f.parentElement?.closest(FILA) && conTexto.some((e) => f.contains(e)));
  const fuera = conTexto.filter((e) => !e.closest(FILA));
  const deFilas = conTexto.filter((e) => filas.slice(0, MAXIMO_FILAS).some((f) => f.contains(e)));
  const elegidos = [...fuera.slice(0, MAXIMO_TEXTOS), ...deFilas];
  const idTexto = new Map(elegidos.map((e, i) => [e, `T${i + 1}`]));
  const arriba = raiz.getBoundingClientRect().top;
  const textos = elegidos.map((e) => {
    const conTestId = e.closest('[data-testid]');
    return {
      id: idTexto.get(e),
      elemento: describir(e),
      y: Math.round(e.getBoundingClientRect().top - arriba),
      letra: getComputedStyle(e).fontSize,
      fila: e.closest(FILA) ? `fila ${filas.findIndex((f) => f.contains(e)) + 1}` : 'no',
      control: e.closest('button, [role="button"], a') ? 'sí' : 'no',
      testIdCercano: conTestId ? limpiarTestId(conTestId.getAttribute('data-testid')) : 'ninguno',
      reglas: reglasDe(e),
      filtro: filtroEn(e),
    };
  });

  // 2) Candidatos.
  const personal = (e) => !describirTexto(textoPropio(e)).startsWith('GENÉRICO');
  const encabezado = [...document.querySelectorAll('#main header span[title], #main header span[dir="auto"]')].find((e) => textoPropio(e) && personal(e));
  const igualAlEncabezado = encabezado ? fuera.find((e) => textoPropio(e) === textoPropio(encabezado)) : undefined;
  const tamano = (e) => Number.parseFloat(getComputedStyle(e).fontSize);
  const masGrande = fuera.filter((e) => personal(e) && !MIEMBROS.test(textoPropio(e))).sort((a, b) => tamano(b) - tamano(a))[0];
  const nombre = igualAlEncabezado ?? masGrande;
  const miembros = fuera.find((e) => MIEMBROS.test(textoPropio(e))) ?? fuera.filter((e) => MIEMBROS.test(normalizar(e.textContent))).at(-1);
  const exacta = fuera.find((e) => e.closest('[data-testid~="group-info-drawer-description-title-input-read-only"]'));
  const descripcion = exacta ?? fuera
    .filter((e) => e !== nombre && e !== miembros && personal(e))
    .sort((a, b) => normalizar(b.textContent).length - normalizar(a.textContent).length)[0];
  const seguro = (valor) => limpiarTestId(valor) === valor && !/["\\]/.test(valor);
  const variantesDe = (elemento) => {
    const variantes = [];
    for (let actual = elemento; actual && actual !== raiz; actual = actual.parentElement) {
      const testId = actual.getAttribute('data-testid');
      if (testId && seguro(testId)) {
        variantes.push(`${INFO} [data-testid="${testId}"]`);
        const dir = elemento.closest('[dir="auto"]');
        if (dir && dir !== actual && actual.contains(dir)) variantes.push(`${INFO} [data-testid="${testId}"] ${dir.localName}[dir="auto"]`);
      }
    }
    return [...new Set(variantes)];
  };
  const medir = (selector) => {
    try {
      return {
        elementos: document.querySelectorAll(selector).length,
        textosAlcanzados: elegidos.filter((e) => e.closest(selector)).map((e) => idTexto.get(e)).join(', ') || 'ninguno',
        contieneControles: [...document.querySelectorAll(selector)].some((e) => e.matches('button, [role="button"]') || e.querySelector('button, [role="button"], input')) ? 'SÍ' : 'no',
      };
    } catch {
      return { elementos: 'selector no válido' };
    }
  };
  const candidato = (id, elemento, criterio) =>
    elemento
      ? {
          id,
          texto: idTexto.get(elemento) ?? 'fuera de la tabla',
          criterio,
          elemento: describir(elemento),
          longitudTotal: normalizar(elemento.textContent).length,
          imagenes: elemento.querySelectorAll('img').length,
          enlaces: elemento.querySelectorAll('a').length,
          hijos: [...elemento.children].slice(0, 6).map(describir),
          hermanos: elemento.parentElement ? [...elemento.parentElement.children].slice(0, 6).map(describir) : [],
          reglas: reglasDe(elemento),
          filtro: filtroEn(elemento),
          cadena: cadena(elemento),
          variantes: variantesDe(elemento).map((selector) => ({ selector, ...medir(selector) })),
        }
      : { id, criterio: 'NO ENCONTRADO' };
  const candidatos = [
    candidato('N', nombre, igualAlEncabezado ? 'igual al nombre del encabezado' : 'la letra más grande'),
    candidato('M', miembros, 'número seguido de «miembros» o equivalente'),
    candidato('D', descripcion, exacta ? 'dentro de la descripción confirmada' : 'el texto más largo fuera de las filas (hipótesis)'),
  ];

  const testIds = {};
  for (const e of raiz.querySelectorAll('[data-testid]')) {
    const v = limpiarTestId(e.getAttribute('data-testid'));
    testIds[v] = (testIds[v] ?? 0) + 1;
  }
  const generales = ['span[data-testid="selectable-text"][dir="auto"]', 'section span[data-testid="selectable-text"]', 'h2', '[data-testid~="selectable-text"]']
    .map((s) => ({ selector: `${INFO} ${s}`, ...medir(`${INFO} ${s}`) }));
  const informe = {
    version: 'diagnóstico de «Info. del grupo», para 0.1.9',
    rf01Activa: Boolean(document.querySelector('style[data-veilix-estilo="nombres"]')),
    esChatInfoDrawer: raiz.matches(INFO),
    raiz: describir(raiz),
    cursorSobreElPanel: raiz.matches(':hover'),
    filasVisibles: filas.length,
    testIds,
    candidatos,
    generales,
    textos,
  };
  const texto = JSON.stringify(informe, null, 2);
  console.table(candidatos.map(({ id, texto: t, criterio, elemento, reglas, filtro }) => ({ id, texto: t, criterio, elemento, reglas, filtro })));
  console.table(textos);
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
  hoja.textContent = [['N', '#f0f'], ['M', '#f80'], ['D', '#0b4']]
    .map(([id, color]) => `[${ATRIBUTO_MARCA}="${id}"] { outline: 3px solid ${color} !important; outline-offset: 2px !important; }`)
    .join('\n');
  document.head.append(hoja);
  for (const [id, elemento] of [['N', nombre], ['M', miembros], ['D', descripcion]]) elemento?.setAttribute(ATRIBUTO_MARCA, id);
  setTimeout(() => {
    hoja.remove();
    document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  }, DURACION_MARCAS);
  console.log(
    `Veilix · ${copiado ? 'el resumen ya está copiado en el portapapeles: pégalo directamente' : 'copia el resumen con el botón «Copiar» de la consola'}. ` +
      'Los contornos (magenta: nombre; naranja: miembros; verde: descripción) se retiran solos en 60 segundos. Cuenta con palabras si cada color rodea lo que dice, sin capturas.',
  );
})();
