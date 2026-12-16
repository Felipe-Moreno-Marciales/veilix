/* global document, getComputedStyle, console, URL, Node, setTimeout -- fragmento para la consola del navegador */
/**
 * Diagnóstico ANONIMIZADO y focalizado del panel «Info. del contacto» de
 * WhatsApp Web, para dos datos que siguen visibles con 0.1.7:
 * - A) el nombre de usuario («@…») bajo el nombre, que RF-01 no difumina en
 *   algunos contactos aunque `USUARIO_INFO_CONTACTO` lo cubría en el contacto
 *   de empresa diagnosticado en 0.1.2-beta.12;
 * - B) las miniaturas de «Archivos, enlaces y documentos» (fotos, vídeos y
 *   enlaces compartidos en el chat), que no tienen ninguna regla.
 *
 * Qué muestra:
 * - A) Cada candidato a usuario: los textos que empiezan por «@» o «~» y los
 *   que están entre el nombre y los botones «Llamar»/«Video»/«Buscar». De cada
 *   uno, su cadena de antecesores hasta el panel (marcando el antecesor común
 *   con el nombre), las reglas de RF-01 que lo alcanzan, dónde está el filtro y
 *   las coincidencias de varias variantes de selector (V1 a V5) en todo el
 *   panel, para medir colisiones.
 * - B) El encabezado «Archivos, enlaces y documentos» y su fila, la galería
 *   (el antecesor común de las miniaturas) y cada miniatura: tipo de imagen y
 *   su origen (solo el tipo), tamaño, el control que la contiene, los textos e
 *   iconos de ese control (duración, «vídeo»…), las reglas de Veilix que la
 *   alcanzan, el filtro y los `data-testid` de la galería, y las variantes de
 *   selector (M1 a M4) con sus coincidencias.
 * - Durante 60 segundos, un contorno rojo en cada candidato a usuario (con su
 *   número C#) y azul en cada miniatura (M#), para comprobar a simple vista que
 *   son lo que se busca. Después se retira solo.
 *
 * Uso: con RF-01, RF-02 y RF-04 activadas, abre la conversación del contacto,
 * pulsa su encabezado para abrir «Info. del contacto», aleja el cursor del panel
 * (déjalo sobre la lista de chats), no pulses ninguna tecla, abre las
 * herramientas de desarrollo (F12) → Consola, pega este archivo completo y
 * pulsa Intro. Si puedes, repite con otro contacto con nombre de usuario y con
 * uno sin él.
 *
 * Privacidad:
 * - No modifica el contenido de la página, no descarga archivos ni hace
 *   peticiones. Solo añade, durante 60 segundos, un `<style>` y atributos
 *   `data-diagnostico-veilix-*` para los contornos, y los retira.
 * - No muestra nombres, nombres de usuario, teléfonos, descripciones, textos
 *   de las miniaturas, direcciones (`src`, `href`, fondos), `data-id`, `title`,
 *   `aria-label` ni `alt`. Solo se muestran tal cual los textos genéricos de
 *   la interfaz de una lista cerrada; del resto, la longitud y su forma.
 * - Los `data-testid` se anonimizan. Revisa el resultado antes de compartirlo.
 */
(() => {
  const DURACION_MARCAS = 60_000;
  const ATRIBUTO_MARCA = 'data-diagnostico-veilix-info-contacto';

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
  const ENCABEZADO_MULTIMEDIA = /^(archivos, enlaces y documentos|multimedia, enlaces y documentos|media, links,? and docs)$/i;
  const ACCIONES = /^(llamar|video|vídeo|buscar|call|search|audio|voz|voice)$/i;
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
  const marcasVeilix = (elemento) => {
    const marcas = new Set();
    for (let actual = elemento; actual; actual = actual.parentElement) {
      for (const atributo of actual.getAttributeNames()) if (atributo.startsWith('data-veilix-')) marcas.add(atributo.replace('data-veilix-', ''));
    }
    return [...marcas].join(', ') || '—';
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

  // Mismos selectores que `src/nucleo/difuminado/selectores.ts` (0.1.7).
  const INFO = '[data-testid="drawer-right"] [data-testid="chat-info-drawer"]';
  const NOMBRE = `${INFO} [data-testid~="contact-info-subtitle"]`;
  const USUARIO = `${INFO} div:has(> div [data-testid~="contact-info-subtitle"]) > div:not(:has([data-testid~="contact-info-subtitle"])) > span[data-testid="selectable-text"][dir="auto"]`;
  const VALOR = ['section-phone-number', 'section-about'].map((s) => `${INFO} [data-testid="${s}"] + div`).join(', ');
  const REGLAS = [
    ['RF-01 nombre', NOMBRE],
    ['RF-01 usuario', USUARIO],
    ['RF-01 valor', VALOR],
    ['RF-02 foto de perfil', ':is(img[src*="pps.whatsapp.net"], [style*="pps.whatsapp.net"], img[src*="/t61.24694-24/"], [style*="/t61.24694-24/"])'],
    ['RF-02 foto de perfil SVG', 'svg:not([data-icon] svg):has(image[*|href*="pps.whatsapp.net"], image[*|href*="/t61.24694-24/"])'],
    ['RF-02 avatar SVG', 'svg:not([data-icon] svg):has(mask):has(image, foreignObject)'],
  ];
  const reglas = (elemento) => REGLAS.filter(([, s]) => coincide(elemento, s)).map(([n]) => n).join(' + ') || 'NINGUNA';

  // 1) Raíz del panel.
  let raiz = document.querySelector(INFO);
  if (!raiz) {
    const titulo = [...document.querySelectorAll('body *')].find((e) => !e.closest('#main, #pane-side') && TITULO.test(textoPropio(e)));
    raiz = titulo?.closest('[data-testid="drawer-right"]') ?? null;
  }
  if (!raiz) {
    console.log('Veilix · no se encontró el panel «Info. del contacto». Ábrelo (pulsa el encabezado de la conversación) y vuelve a ejecutar el fragmento.');
    return;
  }

  const cadena = (elemento, hasta, marcar = () => '') => {
    const pasos = [];
    for (let actual = elemento, nivel = 0; actual && nivel < 16; actual = actual.parentElement, nivel++) {
      const padre = actual.parentElement;
      const posicion = padre ? `${[...padre.children].indexOf(actual) + 1}/${padre.children.length}` : '—';
      pasos.push(`${nivel === 0 ? '·' : `↑${nivel}`} ${describir(actual)} · hijo ${posicion}${marcar(actual)}`);
      if (actual === hasta) break;
    }
    return pasos;
  };
  const conTexto = [...raiz.querySelectorAll('*')].filter((e) => !e.closest('svg') && textoPropio(e) !== '');

  // 2) A) Usuario.
  const nombres = todos(raiz, '[data-testid~="contact-info-subtitle"]');
  const nombre = nombres[0] ?? null;
  const acciones = conTexto.filter((e) => ACCIONES.test(textoPropio(e)));
  const fondoNombre = nombre ? nombre.getBoundingClientRect().bottom : null;
  const techoAcciones = acciones.length ? Math.min(...acciones.map((e) => e.getBoundingClientRect().top)) : null;
  const candidatos = conTexto
    .filter((e) => !esGenerico(textoPropio(e)) && !(nombre && (nombre.contains(e) || e.contains(nombre))))
    .map((e) => {
      const caja = e.getBoundingClientRect();
      const motivos = [];
      if (/^[@~]/.test(textoPropio(e))) motivos.push(`empieza por «${textoPropio(e)[0]}»`);
      if (fondoNombre !== null && techoAcciones !== null && caja.top >= fondoNombre - 2 && caja.bottom <= techoAcciones + 2) motivos.push('entre el nombre y los botones');
      return { e, motivos };
    })
    .filter(({ motivos }) => motivos.length > 0);
  const antecesorComun = (a, b) => {
    for (let actual = a; actual; actual = actual.parentElement) if (actual.contains(b)) return actual;
    return null;
  };
  const VARIANTES_USUARIO = [
    ['V1 actual (USUARIO_INFO_CONTACTO)', USUARIO],
    ['V2 sin [dir="auto"]', `${INFO} div:has(> div [data-testid~="contact-info-subtitle"]) > div:not(:has([data-testid~="contact-info-subtitle"])) > span[data-testid="selectable-text"]`],
    ['V3 selectable-text a cualquier profundidad del hermano', `${INFO} div:has(> div [data-testid~="contact-info-subtitle"]) > div:not(:has([data-testid~="contact-info-subtitle"])) [data-testid="selectable-text"]`],
    ['V4 hermano entero del bloque del nombre', `${INFO} div:has(> div [data-testid~="contact-info-subtitle"]) > div:not(:has([data-testid~="contact-info-subtitle"]))`],
    ['V5 hermano siguiente de cualquier antecesor del nombre', `${INFO} :has([data-testid~="contact-info-subtitle"]) + :not(:has([data-testid~="contact-info-subtitle"], button, [role="button"], svg, img))`],
  ];
  const usuario = candidatos.map(({ e, motivos }, i) => {
    const id = `C${i + 1}`;
    const comun = nombre ? antecesorComun(e, nombre) : null;
    return {
      id,
      elemento: describir(e),
      motivos: motivos.join(' + '),
      tamano: `${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`,
      reglas: reglas(e),
      marcasVeilix: marcasVeilix(e),
      filtro: filtroEn(e),
      variantes: VARIANTES_USUARIO.filter(([, s]) => coincide(e, s)).map(([n]) => n.split(' ')[0]).join(', ') || 'ninguna',
      cadena: cadena(e, raiz, (a) => (a === comun ? '  ◀ antecesor común con el nombre' : '')),
      cadenaDelNombre: comun ? cadena(nombre, comun) : [],
      _e: e,
    };
  });
  const variantesUsuario = VARIANTES_USUARIO.map(([nombreVariante, selector]) => {
    const elegidos = todos(document, selector);
    return {
      variante: nombreVariante,
      coincidencias: elegidos.length,
      contieneCandidatos: usuario.filter((c) => elegidos.some((x) => x.contains(c._e))).map((c) => c.id).join(', ') || 'ninguno',
      contieneElNombre: elegidos.some((x) => nombres.some((n) => x.contains(n))) ? 'SÍ' : 'no',
      contieneControles: elegidos.some((x) => x.matches('button, [role="button"]') || x.querySelector('button, [role="button"]')) ? 'SÍ' : 'no',
      contieneOtrosTextos: elegidos.reduce((total, x) => total + conTexto.filter((t) => x.contains(t) && !usuario.some((c) => c._e === t)).length, 0),
      elementos: elegidos.slice(0, 6).map(describir).join(' | '),
    };
  });

  // 3) B) Multimedia.
  const encabezado = conTexto.find((e) => ENCABEZADO_MULTIMEDIA.test(textoPropio(e))) ?? null;
  const filaEncabezado = encabezado?.closest('[data-testid]') ?? null;
  const esImagen = (e) => {
    if (e.closest('svg') && e.localName !== 'svg') return false;
    const caja = e.getBoundingClientRect();
    if (caja.width < 32 || caja.height < 32) return false;
    return ['img', 'canvas', 'video'].includes(e.localName) || (e.localName === 'svg' && !e.closest('[data-icon]') && caja.width >= 48) || tipoImagenCss(getComputedStyle(e).backgroundImage) !== null;
  };
  const imagenes = [...raiz.querySelectorAll('*')].filter(esImagen).filter((e) => !nombre || e.getBoundingClientRect().top > nombre.getBoundingClientRect().bottom);
  const galeria = imagenes.length >= 2 ? imagenes.slice(1).reduce((comun, e) => antecesorComun(comun, e) ?? comun, imagenes[0]) : (imagenes[0]?.parentElement ?? null);
  const controlDe = (e) => {
    const control = e.closest('button, [role="button"], a[href], [tabindex]:not([tabindex="-1"]), [role="listitem"], [role="gridcell"]');
    return control && raiz.contains(control) ? control : null;
  };
  const miniaturas = imagenes.map((e, i) => {
    const control = controlDe(e);
    const unidad = control ?? e;
    return {
      id: `M${i + 1}`,
      elemento: describir(e),
      tamano: `${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`,
      debajoDelEncabezado: encabezado ? (e.getBoundingClientRect().top >= encabezado.getBoundingClientRect().bottom ? 'sí' : 'no') : '¿sin encabezado?',
      dentroDeLaGaleria: galeria?.contains(e) ? 'sí' : 'no',
      dentroDeLaFilaDelEncabezado: filaEncabezado?.contains(e) ? 'sí' : 'no',
      control: control ? describir(control) : 'ninguno',
      textosDelControl: conTexto.filter((t) => unidad.contains(t)).map((t) => describirTexto(textoPropio(t))).join(' | ') || '—',
      iconosDelControl: [...unidad.querySelectorAll('[data-icon], svg')].map((s) => (s.getAttribute('data-icon') ? `data-icon=${s.getAttribute('data-icon')}` : `svg ${tituloIcono(s)}`)).join(' | ') || '—',
      capasDelControl: [...unidad.querySelectorAll('*')].filter(esImagen).length + (esImagen(unidad) ? 1 : 0),
      reglas: reglas(e),
      marcasVeilix: marcasVeilix(e),
      filtro: filtroEn(e),
      cadenaHastaLaGaleria: cadena(e, galeria ?? raiz),
      _e: e,
      _control: control,
    };
  });
  const filaEnLaGaleria = galeria ? galeria.closest('[data-testid]') : null;
  // Contenedor de la galería: su fila con `data-testid` si es propia (no el panel entero), o la galería.
  const contenedorGaleria = galeria && filaEnLaGaleria && filaEnLaGaleria !== raiz && raiz.contains(filaEnLaGaleria) ? filaEnLaGaleria : galeria;
  const testIdsGaleria = {};
  for (const e of contenedorGaleria ? [contenedorGaleria, ...contenedorGaleria.querySelectorAll('[data-testid]')] : []) {
    const valor = e.getAttribute('data-testid');
    if (valor) testIdsGaleria[limpiarTestId(valor)] = (testIdsGaleria[limpiarTestId(valor)] ?? 0) + 1;
  }
  const VARIANTES_MULTIMEDIA = [
    ['M1 img/canvas/video dentro de block-media-links-docs', `${INFO} [data-testid="block-media-links-docs"] :is(img, canvas, video)`],
    ['M2 fondos en línea dentro de block-media-links-docs', `${INFO} [data-testid="block-media-links-docs"] [style*="background-image"]`],
    ['M3 img/canvas/video en el hermano siguiente de la fila', `${INFO} :has(> [data-testid="block-media-links-docs"]) + * :is(img, canvas, video)`],
    ['M4 cualquier img/canvas/video del panel fuera de la cabecera', `${INFO} :not(header) :is(img, canvas, video)`],
  ];
  const variantesMultimedia = VARIANTES_MULTIMEDIA.map(([nombreVariante, selector]) => {
    const elegidos = todos(document, selector);
    return {
      variante: nombreVariante,
      coincidencias: elegidos.length,
      miniaturasCubiertas: miniaturas.filter((m) => elegidos.some((x) => x === m._e || x.contains(m._e) || m._e.contains(x))).map((m) => m.id).join(', ') || 'ninguna',
      otros: elegidos.filter((x) => !miniaturas.some((m) => x === m._e || x.contains(m._e) || m._e.contains(x))).slice(0, 4).map(describir).join(' | ') || '—',
    };
  });

  const estilo = (sufijo) => (document.querySelector(`style[data-veilix-estilo="${sufijo}"]`)?.textContent ?? '') !== '';
  const resumen = {
    rf01Activa: estilo('nombres'),
    rf02Activa: estilo('fotos'),
    rf04Activa: estilo('mensajes-conversacion'),
    atajoPulsado: [...document.documentElement.getAttributeNames()].some((a) => a.startsWith('data-veilix-revelar-')),
    cursorSobreElPanel: raiz.matches(':hover'),
    raiz: describir(raiz),
    nombres: nombres.length,
    nombreDifuminado: nombre ? filtroEn(nombre) : '—',
    botonesDeAccion: acciones.length,
    candidatosAUsuario: usuario.length,
    candidatosVisibles: usuario.filter((c) => c.filtro === 'NO difuminado').length,
    encabezadoMultimedia: encabezado ? describir(encabezado) : 'NO ENCONTRADO',
    filaDelEncabezado: filaEncabezado ? describir(filaEncabezado) : '—',
    galeria: galeria ? describir(galeria) : 'NO ENCONTRADA',
    filaQueContieneLaGaleria: filaEnLaGaleria ? describir(filaEnLaGaleria) : 'ninguna',
    galeriaDentroDeLaFilaDelEncabezado: galeria && filaEncabezado ? (filaEncabezado.contains(galeria) ? 'sí' : 'no') : '—',
    miniaturas: miniaturas.length,
    miniaturasVisibles: miniaturas.filter((m) => m.filtro === 'NO difuminado').length,
  };
  /** Copia de cada fila sin las claves dadas (y nunca las internas, que guardan elementos). */
  const sin = (filas, ...claves) =>
    filas.map((fila) => Object.fromEntries(Object.entries(fila).filter(([clave]) => !clave.startsWith('_') && !claves.includes(clave))));
  const sinInternos = (filas) => sin(filas);

  console.log('Veilix · «Info. del contacto»: usuario y multimedia (resumen).');
  console.table([resumen]);
  console.log('Veilix · A) candidatos a nombre de usuario (contorno rojo durante 60 s):');
  console.table(sin(usuario, 'cadena', 'cadenaDelNombre'));
  console.log('Veilix · A) variantes de selector para el usuario:');
  console.table(variantesUsuario);
  console.log('Veilix · B) miniaturas de «Archivos, enlaces y documentos» (contorno azul durante 60 s):');
  console.table(sin(miniaturas, 'cadenaHastaLaGaleria'));
  console.log('Veilix · B) variantes de selector para las miniaturas:');
  console.table(variantesMultimedia);

  const galeriaEsqueleto = [];
  const recorrer = (elemento, nivel) => {
    if (galeriaEsqueleto.length >= 120) return;
    galeriaEsqueleto.push(`${'  '.repeat(nivel)}${describir(elemento)} · ${filtroEn(elemento) === 'NO difuminado' ? 'visible' : 'difuminado'}`);
    if (elemento.localName === 'svg') return;
    for (const hijo of elemento.children) recorrer(hijo, nivel + 1);
  };
  if (contenedorGaleria) recorrer(contenedorGaleria, 0);
  console.log(
    'Veilix · resumen (JSON):\n' +
      JSON.stringify(
        {
          resumen,
          usuario: sinInternos(usuario),
          variantesUsuario,
          encabezadoCadena: encabezado ? cadena(encabezado, raiz) : [],
          galeriaCadena: galeria ? cadena(galeria, raiz) : [],
          testIdsGaleria,
          miniaturas: sinInternos(miniaturas),
          variantesMultimedia,
        },
        null,
        2,
      ) +
      '\n\nVeilix · estructura anonimizada de la galería:\n' +
      galeriaEsqueleto.join('\n'),
  );

  // 4) Contornos temporales, para confirmar a simple vista qué es cada C# y M#.
  document.querySelectorAll(`style[${ATRIBUTO_MARCA}-estilo]`).forEach((e) => e.remove());
  document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  const hoja = document.createElement('style');
  hoja.setAttribute(`${ATRIBUTO_MARCA}-estilo`, '');
  hoja.textContent = [
    `[${ATRIBUTO_MARCA}^="C"] { outline: 3px solid #e11 !important; outline-offset: 2px !important; }`,
    `[${ATRIBUTO_MARCA}^="M"] { outline: 3px solid #16f !important; outline-offset: -3px !important; }`,
  ].join('\n');
  document.head.append(hoja);
  for (const c of usuario) c._e.setAttribute(ATRIBUTO_MARCA, c.id);
  for (const m of miniaturas) (m._control ?? m._e).setAttribute(ATRIBUTO_MARCA, m.id);
  setTimeout(() => {
    hoja.remove();
    document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  }, DURACION_MARCAS);
  console.log('Veilix · los contornos (rojo: usuario C#; azul: miniaturas M#) se retiran solos en 60 segundos. Comprueba a simple vista si el contorno rojo rodea exactamente el nombre de usuario y los azules, cada miniatura; cuéntalo con palabras, sin capturas.');
})();
