// @vitest-environment jsdom
/**
 * Selectores del panel «Info. del contacto» sobre la réplica de la estructura
 * observada en WhatsApp Web real (diagnóstico sobre 0.1.2-beta.12).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DESCRIPCION_INFO_CONTACTO,
  GALERIA_INFO_CONTACTO,
  INFO_CONTACTO,
  NOMBRE_INFO_CONTACTO,
  TEXTO_VALOR_INFO_CONTACTO,
  USUARIO_INFO_CONTACTO,
  USUARIO_SECUNDARIO_INFO_CONTACTO,
  VALOR_INFO_CONTACTO,
} from '@/nucleo/difuminado/selectores';
import { montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

const prueba = (elementos: Iterable<Element>) => [...elementos].map((e) => e.getAttribute('data-prueba') ?? e.getAttribute('data-testid') ?? e.localName);

describe('selectores de «Info. del contacto»', () => {
  let wa: WhatsAppSimulado;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
    wa.abrirInfoContacto({ nombre: 'Marta', usuario: '@marta', telefono: '+57 300 1234567', descripcion: 'Texto', emojis: 2 });
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('INFO_CONTACTO es el chat-info-drawer dentro de drawer-right', () => {
    expect(prueba(document.querySelectorAll(INFO_CONTACTO))).toEqual(['chat-info-drawer']);
  });

  it('NOMBRE_INFO_CONTACTO elige el nombre por palabra del data-testid, no el título de la cabecera', () => {
    expect(prueba(document.querySelectorAll(NOMBRE_INFO_CONTACTO))).toEqual(['nombre-info-contacto']);
  });

  it('USUARIO_INFO_CONTACTO elige solo el usuario, ni el nombre, ni la descripción, ni las notas', () => {
    expect(prueba(document.querySelectorAll(USUARIO_INFO_CONTACTO))).toEqual(['usuario-info-contacto']);
  });

  it('VALOR_INFO_CONTACTO elige el div hermano de section-phone-number y section-about, sin las etiquetas', () => {
    const valores = [...document.querySelectorAll(VALOR_INFO_CONTACTO)];
    expect(prueba(valores)).toEqual(['valor-section-phone-number', 'valor-section-about']);
    expect(valores.map((v) => v.textContent)).toEqual(['+57 300 1234567', 'Texto']);
  });

  it('TEXTO_VALOR_INFO_CONTACTO elige el span más externo de cada valor', () => {
    const textos = [...document.querySelectorAll(`:is(${VALOR_INFO_CONTACTO}) :is(${TEXTO_VALOR_INFO_CONTACTO})`)];
    expect(textos.map((t) => t.textContent)).toEqual(['+57 300 1234567', 'Texto']);
    for (const texto of textos) expect(texto.parentElement?.closest(`:is(${VALOR_INFO_CONTACTO}) span`) ?? null).toBeNull();
  });

  it('ninguno elige nada fuera del panel ni sin usuario', () => {
    wa.abrirInfoContacto({ nombre: 'Sin usuario', telefono: '1' });
    expect(document.querySelectorAll(USUARIO_INFO_CONTACTO)).toHaveLength(0);
    wa.cerrarInfoContacto();
    for (const selector of [NOMBRE_INFO_CONTACTO, USUARIO_INFO_CONTACTO, VALOR_INFO_CONTACTO]) expect(document.querySelectorAll(selector)).toHaveLength(0);
  });
});

describe('selectores de «Info. del contacto» con el usuario en el título secundario (diagnóstico real sobre 0.1.7)', () => {
  let wa: WhatsAppSimulado;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
    wa.abrirInfoContacto({ nombre: 'Marta', usuario: '@marta', telefono: '+57 300 1234567', estructuraUsuario: 'titulo-secundario', miniaturas: true });
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('USUARIO_INFO_CONTACTO no alcanza esta estructura (causa de la incidencia)', () => {
    expect(document.querySelectorAll(USUARIO_INFO_CONTACTO)).toHaveLength(0);
  });

  it('USUARIO_SECUNDARIO_INFO_CONTACTO elige solo el usuario, sin el nombre', () => {
    expect(prueba(document.querySelectorAll(USUARIO_SECUNDARIO_INFO_CONTACTO))).toEqual(['usuario-info-contacto']);
    expect(prueba(document.querySelectorAll(NOMBRE_INFO_CONTACTO))).toEqual(['nombre-info-contacto']);
  });

  it('en la estructura anterior, USUARIO_SECUNDARIO_INFO_CONTACTO no elige nada', () => {
    wa.abrirInfoContacto({ nombre: 'Marta', usuario: '@marta', telefono: '1' });
    expect(document.querySelectorAll(USUARIO_SECUNDARIO_INFO_CONTACTO)).toHaveLength(0);
    expect(prueba(document.querySelectorAll(USUARIO_INFO_CONTACTO))).toEqual(['usuario-info-contacto']);
  });

  it('si el título secundario usa la estructura anterior, ambas reglas eligen el mismo elemento', () => {
    const titulo = document.querySelector('[data-testid="contact-info-secondary-title"]');
    const nombre = document.querySelector('[data-prueba="nombre-info-contacto"]')?.parentElement?.closest('span[style]');
    if (!titulo || !nombre) throw new Error('Estructura no encontrada');
    // Variante: el bloque del nombre pasa a ser un div (estructura de 0.1.2-beta.12) y el título secundario se conserva.
    const div = document.createElement('div');
    nombre.replaceWith(div);
    div.append(nombre);
    expect([...document.querySelectorAll(USUARIO_INFO_CONTACTO)]).toEqual([...document.querySelectorAll(USUARIO_SECUNDARIO_INFO_CONTACTO)]);
    expect(document.querySelectorAll(USUARIO_INFO_CONTACTO)).toHaveLength(1);
  });

  it('GALERIA_INFO_CONTACTO elige solo la galería, sin la fila del encabezado ni su contador', () => {
    const galerias = [...document.querySelectorAll(GALERIA_INFO_CONTACTO)];
    expect(prueba(galerias)).toEqual(['galeria-info-contacto']);
    expect(galerias[0]?.querySelectorAll('[data-prueba="miniatura-info-contacto"]')).toHaveLength(4);
    expect(galerias[0]?.querySelector('[data-testid="block-media-links-docs"], [data-prueba="contador-panel"]')).toBeNull();
  });

  it('ninguno elige nada fuera del panel', () => {
    wa.cerrarInfoContacto();
    for (const selector of [USUARIO_SECUNDARIO_INFO_CONTACTO, GALERIA_INFO_CONTACTO]) expect(document.querySelectorAll(selector)).toHaveLength(0);
  });
});

describe('DESCRIPCION_INFO_CONTACTO (etiqueta en un h2, diagnóstico real sobre 0.1.8-beta.0)', () => {
  let wa: WhatsAppSimulado;
  const DATOS = { nombre: 'Marta', usuario: '@marta', telefono: '+57 300 1234567', descripcion: 'Texto privado', emojis: 4, estructuraUsuario: 'titulo-secundario', estructuraDescripcion: 'h2', miniaturas: true } as const;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
    wa.abrirInfoContacto(DATOS);
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('VALOR_INFO_CONTACTO no alcanza la descripción sin section-about (causa de la incidencia)', () => {
    expect(prueba(document.querySelectorAll(VALOR_INFO_CONTACTO))).toEqual(['valor-section-phone-number']);
  });

  it('elige solo el texto de la descripción, sin la etiqueta, el usuario, el nombre ni el texto sin atribuir', () => {
    const elegidos = [...document.querySelectorAll(DESCRIPCION_INFO_CONTACTO)];
    expect(prueba(elegidos)).toEqual(['descripcion-info-contacto']);
    expect(elegidos[0]?.querySelectorAll('img')).toHaveLength(4);
  });

  it('con la estructura de section-about no elige nada: la cubre VALOR_INFO_CONTACTO', () => {
    wa.abrirInfoContacto({ ...DATOS, estructuraDescripcion: 'seccion' });
    expect(document.querySelectorAll(DESCRIPCION_INFO_CONTACTO)).toHaveLength(0);
    expect(prueba(document.querySelectorAll(VALOR_INFO_CONTACTO))).toEqual(['valor-section-phone-number', 'valor-section-about']);
  });

  it('aunque section-about también tuviera un h2, no elige el valor que ya cubre VALOR_INFO_CONTACTO', () => {
    wa.abrirInfoContacto({ ...DATOS, estructuraDescripcion: 'seccion' });
    const etiqueta = document.querySelector('[data-testid="section-about"] > div > div');
    if (!etiqueta) throw new Error('Estructura no encontrada');
    const h2 = document.createElement('h2');
    h2.append(...etiqueta.childNodes);
    etiqueta.append(h2);
    expect(document.querySelectorAll(DESCRIPCION_INFO_CONTACTO)).toHaveLength(0);
  });

  it('no elige nada fuera del panel ni sin descripción', () => {
    wa.abrirInfoContacto({ nombre: 'Sin descripción', telefono: '1', estructuraDescripcion: 'h2' });
    expect(document.querySelectorAll(DESCRIPCION_INFO_CONTACTO)).toHaveLength(0);
    wa.cerrarInfoContacto();
    expect(document.querySelectorAll(DESCRIPCION_INFO_CONTACTO)).toHaveLength(0);
  });
});
