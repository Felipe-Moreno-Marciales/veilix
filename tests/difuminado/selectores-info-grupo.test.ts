// @vitest-environment jsdom
/**
 * Selectores de «Info. del grupo» sobre la réplica de la estructura observada
 * en WhatsApp Web real (diagnóstico sobre 0.1.9).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  DESCRIPCION_INFO_CONTACTO,
  DESCRIPCION_INFO_GRUPO,
  MIEMBROS_INFO_GRUPO,
  NOMBRE_INFO_CONTACTO,
  NOMBRE_INFO_GRUPO,
  USUARIO_INFO_CONTACTO,
  VALOR_INFO_CONTACTO,
} from '@/nucleo/difuminado/selectores';
import { montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

const prueba = (selector: string) => [...document.querySelectorAll(selector)].map((e) => e.getAttribute('data-prueba') ?? e.localName);

describe('selectores de «Info. del grupo»', () => {
  let wa: WhatsAppSimulado;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('cada selector elige solo su dato', () => {
    wa.abrirInfoGrupo({ nombre: 'Grupo', miembros: '25 miembros', descripcion: 'Texto' });
    expect(prueba(NOMBRE_INFO_GRUPO)).toEqual(['nombre-grupo']);
    expect(prueba(MIEMBROS_INFO_GRUPO)).toEqual(['miembros-grupo']);
    expect(prueba(DESCRIPCION_INFO_GRUPO)).toEqual(['descripcion-grupo']);
  });

  it('las reglas de contacto no alcanzan el panel de un grupo, ni las de grupo el de un contacto', () => {
    wa.abrirInfoGrupo({ nombre: 'Grupo', miembros: '25 miembros', descripcion: 'Texto' });
    for (const selector of [NOMBRE_INFO_CONTACTO, USUARIO_INFO_CONTACTO, VALOR_INFO_CONTACTO, DESCRIPCION_INFO_CONTACTO]) expect(prueba(selector)).toEqual([]);
    wa.cerrarInfoGrupo();
    wa.abrirInfoContacto({ nombre: 'Marta', telefono: '+57 300 1234567', descripcion: 'Texto' });
    for (const selector of [NOMBRE_INFO_GRUPO, MIEMBROS_INFO_GRUPO, DESCRIPCION_INFO_GRUPO]) expect(prueba(selector)).toEqual([]);
  });
});
