// @vitest-environment jsdom
/**
 * Selectores de «Info. del contacto» de una empresa sobre la réplica de la
 * estructura observada en WhatsApp Web real (diagnóstico sobre 0.1.10).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  CORREO_INFO_EMPRESA,
  DESCRIPCION_INFO_CONTACTO,
  DESCRIPCION_INFO_EMPRESA,
  NOMBRE_BLOQUEAR_CONTACTO,
  NOMBRE_INFO_CONTACTO,
  NOMBRE_INFO_EMPRESA,
  TELEFONO_INFO_EMPRESA,
  USUARIO_INFO_CONTACTO,
  VALOR_INFO_CONTACTO,
  VALOR_INFO_Y_TELEFONO,
} from '@/nucleo/difuminado/selectores';
import { montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

const prueba = (selector: string) => [...document.querySelectorAll(selector)].map((e) => e.getAttribute('data-prueba') ?? e.localName);
const DE_EMPRESA = [
  [NOMBRE_INFO_EMPRESA, 'nombre-empresa'],
  [TELEFONO_INFO_EMPRESA, 'telefono-empresa'],
  [DESCRIPCION_INFO_EMPRESA, 'descripcion-empresa'],
  [CORREO_INFO_EMPRESA, 'correo-empresa'],
  [VALOR_INFO_Y_TELEFONO, 'telefono-inferior-empresa'],
  [NOMBRE_BLOQUEAR_CONTACTO, 'nombre-bloquear-empresa'],
] as const;

describe('selectores de «Info. del contacto» de una empresa', () => {
  let wa: WhatsAppSimulado;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
  });
  afterEach(() => {
    wa.desmontar();
  });

  it('cada selector elige solo su dato', () => {
    wa.abrirInfoEmpresa({ nombre: 'Empresa Secreta', telefono: '+57 300 1234567', descripcion: 'Descripción privada', correo: 'privado@ejemplo.test' });
    for (const [selector, dato] of DE_EMPRESA) expect(prueba(selector), dato).toEqual([dato]);
  });

  it('las reglas de contacto no alcanzan el panel de una empresa', () => {
    wa.abrirInfoEmpresa({ nombre: 'Empresa Secreta', telefono: '+57 300 1234567', descripcion: 'Descripción privada', correo: 'privado@ejemplo.test' });
    for (const selector of [NOMBRE_INFO_CONTACTO, USUARIO_INFO_CONTACTO, VALOR_INFO_CONTACTO, DESCRIPCION_INFO_CONTACTO]) expect(prueba(selector)).toEqual([]);
  });

  it('las reglas de empresa no alcanzan los paneles observados de un contacto ni de un grupo', () => {
    wa.abrirInfoContacto({ nombre: 'Marta', usuario: '@marta', telefono: '+57 300 1234567', descripcion: 'Texto' });
    wa.abrirInfoGrupo({ nombre: 'Grupo', miembros: '25 miembros', descripcion: 'Texto' });
    for (const [selector, dato] of DE_EMPRESA) expect(prueba(selector), dato).toEqual([]);
  });
});
