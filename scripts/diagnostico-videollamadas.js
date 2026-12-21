/* global document, getComputedStyle, console, URL, Node, window, location, setTimeout, MediaStream, copy -- fragmento para la consola del navegador */
/**
 * Diagnóstico ANONIMIZADO del panel de una videollamada en curso de WhatsApp
 * Web (RF-01, RF-02 y RF-04). Con 0.1.8, el propietario mostró en Chrome el
 * panel de una videollamada con la imagen de la cámara sin difuminar. El
 * diagnóstico de llamadas de 0.1.2 solo tenía evidencia de una llamada de voz
 * (`move_resize_component` › `voip-container-audio-call`).
 *
 * No supone la estructura. Busca:
 * - cada `video` visible (V#) y cada `canvas` visible de 40 × 40 o más fuera de
 *   los mensajes (C#), con su zona (lista de chats, conversación u otra), su
 *   tamaño, si recibe una transmisión en directo (`srcObject`) o un archivo,
 *   si está en espejo (vista propia), su cadena de antecesores anonimizada, las
 *   reglas de Veilix que lo alcanzan y dónde está el filtro;
 * - la raíz del panel (R): el antecesor más externo de los vídeos con un
 *   `data-testid` de llamada o de panel móvil o, si no, el más cercano con
 *   posición fija, y de ella un esqueleto y una tabla de textos, imágenes,
 *   vídeos y controles;
 * - variantes de selector W1 a W5 para los vídeos, con sus coincidencias en
 *   todo el documento, para medir colisiones (por ejemplo, con los vídeos de
 *   los mensajes, que ya difumina RF-04).
 * Durante 60 segundos dibuja un contorno magenta en cada V# y C# y uno azul en
 * la raíz R. Después se retira solo. El resumen se copia al portapapeles si la
 * consola lo permite.
 *
 * Uso: con RF-01, RF-02 y RF-04 activadas, durante una videollamada con el
 * panel a la vista (cámara propia encendida), deja el cursor fuera del panel,
 * no pulses ninguna tecla, abre la consola (F12), pega este archivo completo y
 * pulsa Intro. Si la videollamada se abre en otra ventana, ejecútalo en la
 * consola de esa ventana.
 *
 * Privacidad:
 * - No modifica el contenido de la página, no interactúa con la llamada, no
 *   captura imágenes de los vídeos, no descarga nada ni hace peticiones. Solo
 *   añade, durante 60 segundos, un `<style>` y atributos
 *   `data-diagnostico-veilix-*` para los contornos, y los retira.
 * - No muestra nombres, teléfonos, mensajes, duraciones, `data-id`, `title`,
 *   `aria-label`, `alt`, direcciones, nombres de cámaras ni identificadores de
 *   pistas. Solo se muestran tal cual los textos genéricos de la interfaz de
 *   llamadas de una lista cerrada; del resto, la longitud y su forma. Los
 *   `data-testid` se anonimizan. Revisa el resultado antes de compartirlo.
 */
(() => {
  const DURACION_MARCAS = 60_000;
  const ATRIBUTO_MARCA = 'data-diagnostico-veilix-videollamada';
  const MAXIMO_NODOS = 160;
  const MAXIMO_ANTECESORES = 16;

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
  /** Un `data-testid` que se puede usar tal cual en un selector: el anonimizado no cambia nada. */
  const testIdSeguro = (valor) => valor !== null && limpiarTestId(valor) === valor;
  const CONTENEDOR_MENSAJE = ':is([data-testid="msg-container"], .message-in, .message-out)';
  /** Textos genéricos de la interfaz de llamadas (español e inglés). Cualquier otro texto se anonimiza. */
  const GENERICOS = new Set([
    'llamada', 'llamada de voz', 'llamada de video', 'llamada de vídeo', 'videollamada', 'llamada de grupo', 'llamando…', 'llamando...', 'llamando',
    'sonando…', 'sonando...', 'sonando', 'conectando…', 'conectando...', 'conectando', 'reconectando…', 'reconectando...', 'en espera',
    'cifrada de extremo a extremo', 'cifrado de extremo a extremo', 'colgar', 'finalizar', 'finalizar llamada', 'silenciar', 'activar sonido',
    'micrófono', 'cámara', 'vídeo', 'video', 'altavoz', 'compartir pantalla', 'más opciones', 'minimizar', 'maximizar', 'pantalla completa', 'cerrar',
    'cambiar de cámara', 'cámara desactivada', 'cámara apagada', 'micrófono desactivado', 'silenciado', 'tú',
    'call', 'voice call', 'video call', 'group call', 'calling…', 'calling...', 'calling', 'ringing…', 'ringing...', 'ringing', 'connecting…',
    'connecting...', 'connecting', 'reconnecting…', 'reconnecting...', 'on hold', 'end-to-end encrypted', 'end call', 'hang up', 'mute', 'unmute',
    'microphone', 'camera', 'speaker', 'share screen', 'more options', 'minimize', 'maximize', 'full screen', 'close', 'switch camera',
    'camera off', 'muted', 'you',
  ]);
  const TESTID_PANEL = /call|voip|video|move_resize/i;

  const principal = document.querySelector('#main');
  const normalizar = (texto) => texto.replace(/[‎‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim();
  const textoPropio = (elemento) =>
    normalizar(
      [...elemento.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join(''),
    );
  // Nombre del chat abierto: solo para comparar; nunca se muestra.
  const nombreDelChat = normalizar(principal?.querySelector('header span[dir="auto"], header span[title]')?.textContent ?? '');
  const describirTexto = (texto) => {
    if (GENERICOS.has(texto.toLowerCase())) return `GENÉRICO=«${texto}»`;
    const partes = [`texto(${texto.length})`];
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(texto)) partes.push('PARECE-DURACIÓN');
    if (/^\+?[\d\s().-]{7,}$/.test(texto) && /\d{6,}/.test(texto.replace(/\D/g, ''))) partes.push('PARECE-TELÉFONO');
    if (nombreDelChat && texto === nombreDelChat) partes.push('COINCIDE-CON-EL-NOMBRE-DEL-CHAT');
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
    if (url.startsWith('about:')) return url.slice(0, 12);
    try {
      const host = new URL(url, document.baseURI).hostname;
      if (/(^|\.)pps\.whatsapp\.net$/.test(host)) return 'foto de perfil (pps.whatsapp.net)';
      if (host === 'web.whatsapp.com') return 'web.whatsapp.com';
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

  /** Transmisión del vídeo: en directo (`MediaStream`, solo cuántas pistas), archivo o nada. */
  const fuenteVideo = (video) => {
    const flujo = video.srcObject;
    if (flujo) {
      if (typeof MediaStream !== 'undefined' && flujo instanceof MediaStream) {
        const pistas = flujo.getVideoTracks();
        return `en directo (MediaStream: ${pistas.length} pista(s) de vídeo${pistas.length ? `, ${pistas.filter((p) => p.readyState === 'live').length} activa(s)` : ''}, ${flujo.getAudioTracks().length} de audio)`;
      }
      return 'srcObject de otro tipo';
    }
    return `archivo (${tipoOrigen(video.currentSrc || video.getAttribute('src'))})`;
  };
  const enEspejo = (elemento) => {
    for (let actual = elemento, niveles = 0; actual && niveles < 4; actual = actual.parentElement, niveles++) {
      const matriz = /^matrix\(([-\d.e]+)/.exec(getComputedStyle(actual).transform);
      if (matriz && Number(matriz[1]) < 0) return niveles === 0 ? 'sí (propio)' : `sí (${niveles} arriba)`;
    }
    return 'no';
  };

  // Reglas de Veilix que pueden alcanzar estos elementos (mismos selectores que `selectores.ts`).
  const REGLAS = [
    ['RF-02 foto de perfil', ':is(img[src*="pps.whatsapp.net"], [style*="pps.whatsapp.net"], img[src*="/t61.24694-24/"], [style*="/t61.24694-24/"])'],
    ['RF-02 foto de perfil SVG', 'svg:not([data-icon] svg):has(image[*|href*="pps.whatsapp.net"], image[*|href*="/t61.24694-24/"])'],
    ['RF-02 avatar SVG', 'svg:not([data-icon] svg):has(mask):has(image, foreignObject)'],
    ['RF-02 avatar predeterminado', '[data-icon^="default-user"], [data-icon^="default-group"], [data-icon^="default-contact"], [data-icon^="default-community"]'],
    ['RF-04 multimedia', `#main ${CONTENEDOR_MENSAJE} :is(img[src^="blob:"], img[src^="data:image/jpeg"], video, canvas, [style*="blob:"])`],
    ['RF-01 nombre de la llamada', '[data-testid="voip-call-participant-info-name"]'],
    ['RF-04 estado y duración de la llamada', ':is([data-testid="voip-call-participant-info-call-state-text"], [data-testid="voip-call-timer"]):not(:has(button, [role="button"]))'],
  ];
  const reglas = (elemento) =>
    REGLAS.filter(([, selector]) => {
      try {
        return elemento.closest(selector) !== null;
      } catch {
        return false;
      }
    })
      .map(([nombre]) => nombre)
      .join('+') || 'NINGUNA';
  const marcasVeilix = (elemento) => {
    const marcas = new Set();
    for (let actual = elemento; actual; actual = actual.parentElement) {
      for (const atributo of actual.getAttributeNames()) if (atributo.startsWith('data-veilix-')) marcas.add(atributo.replace('data-veilix-', ''));
    }
    return [...marcas].join(', ') || '—';
  };
  const filtroEn = (elemento) => {
    for (let actual = elemento, niveles = 0; actual; actual = actual.parentElement, niveles++) {
      const filtro = getComputedStyle(actual).filter;
      if (filtro !== 'none') return niveles === 0 ? `propio ${filtro}` : `antecesor (${niveles} arriba) ${filtro}`;
    }
    return 'NO difuminado';
  };
  const zona = (elemento) => {
    if (elemento.closest(`#main ${CONTENEDOR_MENSAJE}`)) return 'mensaje de la conversación';
    if (elemento.closest('#main')) return 'conversación (#main), fuera de los mensajes';
    if (elemento.closest('#pane-side')) return 'lista de chats (#pane-side)';
    if (elemento.closest('#side')) return 'columna izquierda (#side)';
    return 'fuera de #main y de la lista de chats';
  };
  const caja = (elemento) => {
    const c = elemento.getBoundingClientRect();
    const centro = c.left + c.width / 2;
    return `${Math.round(c.width)}×${Math.round(c.height)} (${centro < window.innerWidth / 3 ? 'izquierda' : centro > (window.innerWidth * 2) / 3 ? 'derecha' : 'centro'})`;
  };

  const describir = (elemento) => {
    const partes = [elemento.localName + clasesSemanticas(elemento)];
    for (const atributo of ['role', 'data-testid', 'data-icon', 'tabindex', 'dir', 'type', 'aria-pressed', 'aria-modal', 'autoplay', 'muted', 'playsinline']) {
      const valor = elemento.getAttribute(atributo);
      if (valor !== null) partes.push(valor === '' ? `[${atributo}]` : `[${atributo}=${atributo === 'data-testid' ? limpiarTestId(valor) : valor}]`);
    }
    for (const atributo of ['data-id', 'aria-label', 'title', 'alt', 'href', 'src', 'style']) {
      if (elemento.hasAttribute(atributo)) partes.push(`[${atributo}]`);
    }
    for (const atributo of elemento.getAttributeNames()) {
      if (atributo.startsWith('data-veilix-')) partes.push(`[${atributo}]`);
    }
    if (elemento.localName === 'svg') partes.push(` título=${tituloIcono(elemento)}`);
    if (elemento.localName === 'img') partes.push(` origen=${tipoOrigen(elemento.currentSrc || elemento.getAttribute('src'))}`);
    if (elemento.localName === 'video') partes.push(` fuente=${fuenteVideo(elemento)}`);
    const estilo = getComputedStyle(elemento);
    const fondo = tipoImagenCss(estilo.backgroundImage);
    if (fondo) partes.push(` fondo=${fondo}`);
    if (estilo.position === 'fixed') partes.push(' POSICIÓN-FIJA');
    if (estilo.position === 'absolute') partes.push(' absoluta');
    const texto = textoPropio(elemento);
    if (texto) partes.push(` ${describirTexto(texto)}`);
    return partes.join('');
  };

  // 1) Contexto de ejecución.
  const estilos = [...document.querySelectorAll('style[data-veilix-estilo]')].map((e) => e.getAttribute('data-veilix-estilo'));
  const contexto = {
    version: 'diagnóstico de videollamadas, para 0.1.9',
    ventana: window.top === window ? (window.opener ? 'ventana emergente (abierta por otra)' : 'ventana principal') : 'marco (iframe)',
    origen: location.origin,
    primerSegmentoDeRuta: `/${location.pathname.split('/')[1] ?? ''}`,
    hayConversacion: Boolean(principal),
    estilosDeVeilix: estilos.join(', ') || 'ninguno',
    atajoPulsado: [...document.documentElement.getAttributeNames()].some((a) => a.startsWith('data-veilix-revelar-')),
    marcos: document.querySelectorAll('iframe').length,
  };

  // 2) Vídeos y lienzos visibles.
  const visible = (e) => {
    const c = e.getBoundingClientRect();
    return c.width > 0 && c.height > 0 && c.bottom > 0 && c.top < window.innerHeight && c.right > 0 && c.left < window.innerWidth;
  };
  const videos = [...document.querySelectorAll('video')].filter(visible);
  const lienzos = [...document.querySelectorAll('canvas')].filter((c) => {
    const r = c.getBoundingClientRect();
    return visible(c) && r.width >= 40 && r.height >= 40 && !c.closest(`#main ${CONTENEDOR_MENSAJE}`);
  });
  const medios = [...videos.map((e, i) => ({ id: `V${i + 1}`, e })), ...lienzos.map((e, i) => ({ id: `C${i + 1}`, e }))];
  const cadena = (elemento) => {
    const pasos = [];
    for (let actual = elemento.parentElement; actual && actual !== document.body && pasos.length < MAXIMO_ANTECESORES; actual = actual.parentElement) {
      pasos.push(describir(actual));
    }
    return pasos;
  };
  const filasMedios = medios.map(({ id, e }) => ({
    id,
    elemento: describir(e),
    zona: zona(e),
    tamano: caja(e),
    espejo: enEspejo(e),
    reproduciendo: e.localName === 'video' ? (e.paused ? 'en pausa' : 'sí') : '—',
    ajuste: getComputedStyle(e).objectFit,
    reglas: reglas(e),
    marcasVeilix: marcasVeilix(e),
    filtro: filtroEn(e),
    testIdMasCercano: (() => {
      const t = e.parentElement?.closest('[data-testid]');
      return t ? limpiarTestId(t.getAttribute('data-testid')) : 'ninguno';
    })(),
    cadena: cadena(e),
  }));

  // 3) Raíz del panel: el antecesor más externo con data-testid de llamada; si no, el más cercano con posición fija.
  const raizDe = (e) => {
    let externa = null;
    for (let actual = e.parentElement; actual && actual !== document.body; actual = actual.parentElement) {
      if (actual.matches('#main, #pane-side, #side, #app')) break;
      if (TESTID_PANEL.test(actual.getAttribute('data-testid') ?? '')) externa = actual;
    }
    if (externa) return externa;
    for (let actual = e.parentElement; actual && actual !== document.body; actual = actual.parentElement) {
      if (getComputedStyle(actual).position === 'fixed' || actual.getAttribute('role') === 'dialog') return actual;
    }
    return null;
  };
  const raices = [...new Set(medios.filter(({ e }) => !e.closest(`#main ${CONTENEDOR_MENSAJE}`)).map(({ e }) => raizDe(e)).filter(Boolean))]
    .filter((r, _, lista) => !lista.some((otra) => otra !== r && otra.contains(r)))
    .slice(0, 2);

  const filas = [];
  const esqueletos = [];
  raices.forEach((raiz, i) => {
    const id = `R${i + 1}`;
    for (const e of [raiz, ...raiz.querySelectorAll('*')]) {
      if (e.parentElement?.closest('svg')) continue;
      const r = e.getBoundingClientRect();
      const texto = textoPropio(e);
      const medio = e.localName === 'video' || e.localName === 'canvas';
      const imagen = e.localName === 'img' || (e.localName === 'svg' && r.width >= 20) || tipoImagenCss(getComputedStyle(e).backgroundImage);
      const control = e.matches('button, [role="button"], input');
      if (!texto && !imagen && !control && !medio) continue;
      filas.push({
        raiz: id,
        elemento: describir(e),
        tamano: caja(e),
        clase: medio ? 'vídeo o lienzo' : control ? 'control' : imagen ? 'imagen' : 'texto',
        reglas: reglas(e),
        marcasVeilix: marcasVeilix(e),
        filtro: filtroEn(e),
      });
    }
    const lineas = [];
    const recorrer = (elemento, nivel) => {
      if (lineas.length >= MAXIMO_NODOS) return;
      lineas.push(`${'  '.repeat(nivel)}${describir(elemento)} · ${filtroEn(elemento) === 'NO difuminado' ? 'visible' : 'difuminado'}`);
      if (elemento.localName === 'svg') return;
      for (const hijo of elemento.children) recorrer(hijo, nivel + 1);
    };
    recorrer(raiz, 0);
    esqueletos.push(`${id} · zona: ${zona(raiz)} · ${caja(raiz)}\n  ascendencia: ${cadena(raiz).slice(0, 8).join(' < ') || '(body)'}\n${lineas.join('\n')}`);
  });

  // 4) Variantes de selector para los vídeos, con sus coincidencias en todo el documento.
  const medir = (selector) => {
    try {
      const todos = [...document.querySelectorAll(selector)];
      return {
        coincidencias: todos.length,
        videosDelPanel: todos.filter((e) => medios.some((m) => m.e === e) && !e.closest(`#main ${CONTENEDOR_MENSAJE}`)).length,
        enMensajes: todos.filter((e) => e.closest(`#main ${CONTENEDOR_MENSAJE}`)).length,
        otros: todos.filter((e) => !medios.some((m) => m.e === e) && !e.closest(`#main ${CONTENEDOR_MENSAJE}`)).length,
      };
    } catch {
      return { coincidencias: 'selector no válido' };
    }
  };
  const variantes = [
    { id: 'W1', descripcion: 'todo video fuera de los mensajes', selector: `video:not(${CONTENEDOR_MENSAJE} video)` },
    { id: 'W2', descripcion: 'video en el panel móvil', selector: '[data-testid="move_resize_component"] video' },
    { id: 'W3', descripcion: 'video bajo un data-testid de voip', selector: '[data-testid*="voip"] video' },
    { id: 'W4', descripcion: 'video bajo un data-testid de llamada', selector: '[data-testid*="call"] video' },
  ];
  const testIdsCercanos = new Set(
    videos.map((v) => v.parentElement?.closest('[data-testid]')?.getAttribute('data-testid') ?? null).filter((t) => testIdSeguro(t)),
  );
  [...testIdsCercanos].slice(0, 3).forEach((t, i) => {
    variantes.push({ id: `W5.${i + 1}`, descripcion: 'video bajo su data-testid más cercano', selector: `[data-testid="${t}"] video` });
  });
  const filasVariantes = variantes.map((v) => ({ ...v, ...medir(v.selector) }));

  const resumen = {
    ...contexto,
    videosVisibles: videos.length,
    videosEnMensajes: videos.filter((v) => v.closest(`#main ${CONTENEDOR_MENSAJE}`)).length,
    lienzosFueraDeMensajes: lienzos.length,
    raicesDePanel: raices.length,
    cursorSobreElPanel: raices.some((r) => r.matches(':hover')),
    mediosSinDifuminar: filasMedios.filter((f) => f.filtro === 'NO difuminado').map((f) => f.id).join(', ') || 'ninguno',
    textosNoGenericosVisibles: filas.filter((f) => f.clase === 'texto' && !/GENÉRICO=/.test(f.elemento) && f.filtro === 'NO difuminado').length,
    imagenesVisibles: filas.filter((f) => f.clase === 'imagen' && !/título=(wds-ic-|.*\(nombre de icono\))/.test(f.elemento) && f.filtro === 'NO difuminado').length,
  };
  const informe = { resumen, medios: filasMedios, variantes: filasVariantes, elementosDelPanel: filas, estructura: esqueletos };
  const texto = JSON.stringify(informe, null, 2);

  console.log('Veilix · videollamadas (RF-01, RF-02 y RF-04): resumen.');
  console.table([resumen]);
  console.table(filasMedios.map((f) => Object.fromEntries(Object.entries(f).filter(([clave]) => clave !== 'cadena'))));
  console.table(filasVariantes);
  if (medios.length === 0) {
    console.log('Veilix · no se encontró ningún vídeo ni lienzo visible. Si la videollamada está en otra ventana, ejecuta el fragmento en la consola de esa ventana.');
  }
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
    `[${ATRIBUTO_MARCA}^="V"], [${ATRIBUTO_MARCA}^="C"] { outline: 3px solid #e0e !important; outline-offset: -3px !important; }`,
    `[${ATRIBUTO_MARCA}^="R"] { outline: 3px solid #29f !important; outline-offset: 2px !important; }`,
  ].join('\n');
  document.head.append(hoja);
  for (const { id, e } of medios) e.setAttribute(ATRIBUTO_MARCA, id);
  raices.forEach((r, i) => r.setAttribute(ATRIBUTO_MARCA, `R${i + 1}`));
  setTimeout(() => {
    hoja.remove();
    document.querySelectorAll(`[${ATRIBUTO_MARCA}]`).forEach((e) => e.removeAttribute(ATRIBUTO_MARCA));
  }, DURACION_MARCAS);
  console.log(
    `Veilix · ${copiado ? 'el resumen ya está copiado en el portapapeles: pégalo directamente' : 'copia el resumen con el botón «Copiar» de la consola'}. ` +
      'Los contornos (magenta: vídeos V# y lienzos C#; azul: raíz del panel R#) se retiran solos en 60 segundos. Cuenta con palabras qué rodea cada contorno (tu cámara, la otra persona, el panel entero), sin capturas.',
  );
})();
