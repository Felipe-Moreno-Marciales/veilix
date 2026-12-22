// @vitest-environment jsdom
/**
 * Selectores de las llamadas sobre la réplica de las estructuras observadas en
 * WhatsApp Web real (diagnóstico sobre 0.1.2): panel flotante y tarjetas; y
 * de la videollamada (diagnóstico sobre 0.1.8).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CONTENEDOR_VIDEOLLAMADA,
  DATOS_PANEL_LLAMADA,
  LIENZO_VIDEOLLAMADA,
  NOMBRE_LLAMADA,
  TEXTO_NOMBRE_LLAMADA,
  TEXTO_REGISTRO_LLAMADA,
} from '@/nucleo/difuminado/selectores';
import { MENSAJES_LLAMADAS, montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

const prueba = (elementos: Iterable<Element>) => [...elementos].map((e) => e.getAttribute('data-prueba') ?? e.getAttribute('data-testid') ?? e.localName);

describe('selectores de las llamadas', () => {
  let wa: WhatsAppSimulado;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
    wa.abrirConversacionObservada('Ana', MENSAJES_LLAMADAS.slice(0, 2));
    wa.abrirPanelLlamada({ nombre: 'Ana', duracion: '00:10' });
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('NOMBRE_LLAMADA y TEXTO_NOMBRE_LLAMADA eligen el nombre del panel', () => {
    expect(prueba(document.querySelectorAll(NOMBRE_LLAMADA))).toEqual(['contenedor-nombre-llamada']);
    expect(prueba(document.querySelectorAll(`:is(${NOMBRE_LLAMADA}) :is(${TEXTO_NOMBRE_LLAMADA})`))).toEqual(['nombre-llamada']);
  });

  it('DATOS_PANEL_LLAMADA elige el estado y la duración, nunca un contenedor con controles', () => {
    expect(prueba(document.querySelectorAll(DATOS_PANEL_LLAMADA))).toEqual(['estado-llamada', 'duracion-llamada']);
    const boton = document.createElement('button');
    document.querySelector('[data-prueba="duracion-llamada"]')?.append(boton);
    expect(prueba(document.querySelectorAll(DATOS_PANEL_LLAMADA))).toEqual(['estado-llamada']);
  });

  it('TEXTO_REGISTRO_LLAMADA elige el título y el estado de cada tarjeta, sin el icono, msg-meta ni la tarjeta', () => {
    expect(prueba(document.querySelectorAll(TEXTO_REGISTRO_LLAMADA))).toEqual(['titulo-llamada', 'detalle-llamada', 'titulo-llamada', 'detalle-llamada']);
  });

  it('TEXTO_REGISTRO_LLAMADA no elige nada fuera de una tarjeta de llamada de un mensaje', () => {
    const suelta = document.createElement('div');
    suelta.setAttribute('data-testid', 'call-log-system-message');
    suelta.append(Object.assign(document.createElement('span'), { textContent: 'Llamada' }));
    document.body.append(suelta);
    expect([...document.querySelectorAll(TEXTO_REGISTRO_LLAMADA)].some((e) => suelta.contains(e))).toBe(false);
  });
});

describe('selectores de la videollamada', () => {
  let wa: WhatsAppSimulado;
  const lienzos = () => document.querySelectorAll(`:is(${CONTENEDOR_VIDEOLLAMADA}) :is(${LIENZO_VIDEOLLAMADA})`);
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
    wa.abrirConversacionObservada('Ana', MENSAJES_LLAMADAS);
    wa.abrirPanelVideollamada({ nombre: 'Ana', duracion: '0:42' });
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('NOMBRE_LLAMADA y TEXTO_NOMBRE_LLAMADA eligen el nombre de la cabecera, solo el span más externo', () => {
    expect(prueba(document.querySelectorAll(NOMBRE_LLAMADA))).toEqual(['contenedor-nombre-videollamada']);
    expect(prueba(document.querySelectorAll(`:is(${NOMBRE_LLAMADA}) :is(${TEXTO_NOMBRE_LLAMADA})`))).toEqual(['nombre-videollamada']);
  });

  it('DATOS_PANEL_LLAMADA elige la duración de la cabecera', () => {
    expect(prueba(document.querySelectorAll(DATOS_PANEL_LLAMADA))).toEqual(['duracion-videollamada']);
  });

  it('los lienzos de la videollamada son los dos canvas del contenedor, nada más', () => {
    expect(prueba(lienzos())).toEqual(['lienzo-principal', 'lienzo-recuadro']);
  });

  it('no eligen la multimedia de los mensajes ni un canvas fuera del contenedor', () => {
    const suelto = document.createElement('canvas');
    document.body.append(suelto);
    document.querySelector('#main [data-testid="msg-container"]')?.append(document.createElement('canvas'));
    const elegidos = [...lienzos()];
    expect(elegidos).not.toContain(suelto);
    expect(elegidos.some((e) => e.closest('#main'))).toBe(false);
  });

  it('con el panel de voz y el de vídeo a la vez, cada nombre tiene su contenedor', () => {
    wa.abrirPanelLlamada({ nombre: 'Ana' });
    expect(prueba(document.querySelectorAll(NOMBRE_LLAMADA)).sort()).toEqual(['contenedor-nombre-llamada', 'contenedor-nombre-videollamada']);
  });
});
