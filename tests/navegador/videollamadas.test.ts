/**
 * Videollamadas: panel de una videollamada en curso con la estructura
 * confirmada por el diagnóstico real sobre 0.1.8 (`voip-container-video-call`,
 * sin `video`, con la imagen en `canvas`). Desde 0.1.9-beta.1, «Difuminar
 * llamadas» difumina la imagen, el nombre de la cabecera, el
 * avatar y la duración; la barra de controles, el candado y el indicador de
 * micrófono nunca. En Chromium,
 * Firefox y WebKit de Playwright; no demuestra compatibilidad con WhatsApp Web
 * real.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { PREFERENCIAS_PREDETERMINADAS, type Preferencias } from '@/almacenamiento/preferencias';
import type { IdFuncionalidad } from '@/funcionalidades/catalogo';
import { MODULOS_FUNCIONALIDADES } from '@/funcionalidades/registro';
import { DESENFOQUE } from '@/nucleo/difuminado/hoja-estilos';
import { GestorModulos } from '@/nucleo/gestor-modulos';
import { MENSAJES_LLAMADAS, montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

const FILTRO_VEILIX = `blur(${DESENFOQUE})`;
const CINCO = ['difuminarNombres', 'difuminarFotos', 'difuminarMensajesRecientes', 'difuminarMensajesConversacion', 'difuminarCampoEntrada'] as const;
const SEIS = [...CINCO, 'difuminarLlamadas'] as const;

function preferenciasCon(...ids: IdFuncionalidad[]): Preferencias {
  const funcionalidades = { ...PREFERENCIAS_PREDETERMINADAS.funcionalidades };
  for (const id of ids) funcionalidades[id] = true;
  return { ...PREFERENCIAS_PREDETERMINADAS, funcionalidades };
}

function difuminado(elemento: Element): boolean {
  for (let actual: Element | null = elemento; actual; actual = actual.parentElement) {
    if (getComputedStyle(actual).filter !== 'none') return true;
  }
  return false;
}

/** Filtros de Veilix (de 6 a 30 px) en la cadena del elemento: el propio y sus antecesores. */
function filtrosVeilix(elemento: Element): number {
  let total = 0;
  for (let actual: Element | null = elemento; actual; actual = actual.parentElement) {
    if (/^blur\((?:[6-9]|[12]\d|30)px\)$/.test(getComputedStyle(actual).filter)) total++;
  }
  return total;
}

function requerir<T>(valor: T | null | undefined): T {
  if (valor === null || valor === undefined) throw new Error('Elemento no encontrado');
  return valor;
}

function zonaNeutra(): HTMLElement {
  let zona = document.getElementById('zona-neutra');
  if (!zona) {
    zona = document.createElement('div');
    zona.id = 'zona-neutra';
    zona.style.cssText = 'position:fixed;right:0;top:0;width:40px;height:40px;z-index:2147483647';
    document.body.append(zona);
  }
  return zona;
}

const siguienteFotograma = () =>
  new Promise<void>((resolver) => {
    requestAnimationFrame(() => {
      resolver();
    });
  });

describe('videollamadas: imagen, nombre y avatar del panel', () => {
  let wa: WhatsAppSimulado;
  let contexto: AbortController;
  let gestor: GestorModulos;

  beforeEach(async () => {
    window.scrollTo(0, 0);
    wa = montarWhatsAppSimulado();
    wa.abrirConversacionObservada('Marta Secreta', MENSAJES_LLAMADAS);
    wa.abrirPanelVideollamada({ nombre: 'Marta Secreta', duracion: '0:42' });
    contexto = new AbortController();
    gestor = new GestorModulos({ modulos: MODULOS_FUNCIONALIDADES, documento: document, senal: contexto.signal });
    await userEvent.hover(zonaNeutra());
  });

  afterEach(() => {
    gestor.detenerTodo();
    contexto.abort();
    wa.desmontar();
  });

  const aplicar = async (...ids: IdFuncionalidad[]) => {
    gestor.aplicar(preferenciasCon(...ids));
    await siguienteFotograma();
  };
  const uno = (prueba: string) => requerir(document.querySelector(`[data-prueba="${prueba}"]`));
  const lienzos = () => [uno('lienzo-principal'), uno('lienzo-recuadro')];
  const nombre = () => uno('nombre-videollamada');
  const avatar = () => uno('avatar-videollamada');
  const duracion = () => uno('duracion-videollamada');
  const datos = () => [...lienzos(), nombre(), avatar(), duracion()];
  /** Partes del panel que nunca deben difuminarse. */
  const intocables = () => [
    uno('panel-videollamada'),
    uno('contenedor-videollamada'),
    uno('cabecera-videollamada'),
    uno('contenedor-nombre-videollamada'),
    uno('indicador-microfono-videollamada'),
    uno('barra-candado-videollamada'),
    uno('controles-videollamada'),
    ...document.querySelectorAll('[data-prueba="panel-videollamada"] button'),
  ];
  const describir = (e: Element) => e.getAttribute('data-prueba') ?? e.getAttribute('data-testid') ?? e.localName;

  it('la página reproduce el panel fuera de #main, sin video, con dos canvas y los controles fuera del contenedor', () => {
    expect(uno('panel-videollamada').closest('#main')).toBeNull();
    expect(uno('panel-videollamada').querySelector('video')).toBeNull();
    expect(uno('contenedor-videollamada').querySelectorAll('canvas')).toHaveLength(2);
    expect(uno('contenedor-videollamada').contains(uno('controles-videollamada'))).toBe(false);
  });

  it('sin interruptores, la imagen, el nombre, el avatar y la duración se ven', () => {
    for (const elemento of datos()) expect(difuminado(elemento), describir(elemento)).toBe(false);
  });

  it('«Difuminar llamadas» difumina los dos canvas, el nombre, el avatar y la duración con la intensidad general (6 px por omisión), cada uno con un único filtro', async () => {
    await aplicar('difuminarLlamadas');
    for (const elemento of datos()) {
      expect(getComputedStyle(elemento).filter, describir(elemento)).toBe(FILTRO_VEILIX);
      expect(filtrosVeilix(elemento), describir(elemento)).toBe(1);
    }
    expect(getComputedStyle(uno('contenedor-nombre-videollamada')).filter).toBe('none');
    for (const elemento of intocables()) expect(difuminado(elemento), describir(elemento)).toBe(false);
  });

  it('con la intensidad general en 25 px, la imagen y los datos del panel usan 25 px', async () => {
    gestor.aplicar({ ...preferenciasCon('difuminarLlamadas'), intensidad: 25 });
    await siguienteFotograma();
    for (const elemento of datos()) expect(getComputedStyle(elemento).filter, describir(elemento)).toBe('blur(25px)');
  });

  it('RF-01, RF-02 y RF-04 ya no difuminan nada del panel', async () => {
    await aplicar(...CINCO);
    for (const elemento of datos()) expect(difuminado(elemento), describir(elemento)).toBe(false);
  });

  it('con los seis activos, cada dato tiene un único filtro y no se difumina el panel, el candado ni los controles', async () => {
    await aplicar(...SEIS);
    for (const elemento of datos()) expect(filtrosVeilix(elemento), describir(elemento)).toBe(1);
    for (const elemento of intocables()) expect(difuminado(elemento), describir(elemento)).toBe(false);
  });

  it('el cursor sobre una capa del panel (la cabecera) revela la imagen; sobre los controles, no', async () => {
    await aplicar(...SEIS);
    await userEvent.hover(uno('cabecera-videollamada'));
    await expect.poll(() => lienzos().some(difuminado)).toBe(false);
    await userEvent.hover(uno('control-Cámara'));
    await expect.poll(() => lienzos().every(difuminado)).toBe(true);
    await userEvent.hover(zonaNeutra());
    await expect.poll(() => datos().every(difuminado)).toBe(true);
  });

  it('el atajo revela la imagen, el nombre y el avatar, y los vuelve a difuminar al soltarlo', async () => {
    await aplicar(...SEIS);
    await userEvent.keyboard('{Control>}{Shift>}[Space>]');
    await expect.poll(() => datos().some(difuminado)).toBe(false);
    await userEvent.keyboard('[/Space]{/Shift}{/Control}');
    await expect.poll(() => datos().every(difuminado)).toBe(true);
  });

  it('los controles siguen funcionando: cámara, silenciar, candado y colgar', async () => {
    await aplicar(...SEIS);
    await userEvent.click(uno('control-Cámara'));
    await userEvent.click(uno('control-Silenciar'));
    await userEvent.click(uno('control-Cifrado de extremo a extremo'));
    await userEvent.click(uno('control-Colgar'));
    expect(wa.clics.get('Cámara')).toBe(1);
    expect(wa.clics.get('Silenciar')).toBe(1);
    expect(wa.clics.get('Cifrado de extremo a extremo')).toBe(1);
    expect(wa.clics.get('Colgar')).toBe(1);
    expect(document.querySelector('[data-prueba="panel-videollamada"]')).toBeNull();
  });

  it('protege el panel al aparecer después de activar los interruptores y al volver a abrirse', async () => {
    wa.cerrarPanelVideollamada();
    await aplicar(...SEIS);
    wa.abrirPanelVideollamada({ nombre: 'Luis Privado' });
    await siguienteFotograma();
    for (const elemento of datos()) expect(filtrosVeilix(elemento), describir(elemento)).toBe(1);
    wa.cerrarPanelVideollamada();
    wa.abrirPanelVideollamada({ nombre: 'Marta Secreta' });
    await siguienteFotograma();
    expect(datos().every(difuminado)).toBe(true);
  });

  it('al desactivar los seis se restaura todo, sin estilos ni marcas', async () => {
    await aplicar(...SEIS);
    await aplicar();
    for (const elemento of datos()) expect(difuminado(elemento), describir(elemento)).toBe(false);
    expect(document.querySelectorAll('style[data-veilix-estilo]')).toHaveLength(0);
    expect([...document.querySelectorAll('*')].filter((e) => e.getAttributeNames().some((a) => a.startsWith('data-veilix-')))).toEqual([]);
  });

  it('la multimedia de los mensajes y el panel de una llamada de voz siguen con un único filtro', async () => {
    wa.abrirPanelLlamada({ nombre: 'Marta Secreta' });
    await aplicar(...SEIS);
    for (const elemento of document.querySelectorAll('#main [data-prueba="multimedia"] img, [data-prueba="nombre-llamada"], [data-prueba="duracion-llamada"]')) {
      expect(filtrosVeilix(elemento), describir(elemento)).toBe(1);
    }
  });
});
