// @vitest-environment jsdom
/**
 * Selectores de la lista de chats con «Archivados» abierto, sobre la réplica
 * de la estructura observada en WhatsApp Web real (diagnóstico sobre
 * 0.1.9-beta.2): `archived-drawer` › `archived-chatlist`, fuera de `#pane-side`.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clasificarFila } from '@/nucleo/difuminado/marcador-lista-chats';
import { esFilaContacto } from '@/nucleo/difuminado/marcador-nombres';
import { FILA_CHAT, LISTA_ARCHIVADOS, PANEL_LISTA_CHATS } from '@/nucleo/difuminado/selectores';
import { montarWhatsAppSimulado, type WhatsAppSimulado } from '../apoyo/whatsapp-simulado';

describe('selectores de «Archivados»', () => {
  let wa: WhatsAppSimulado;
  beforeEach(() => {
    wa = montarWhatsAppSimulado();
    wa.abrirArchivados([
      { nombre: 'Lucía Archivada', vistaPrevia: 'Llamada' },
      { nombre: 'Grupo Archivado', vistaPrevia: 'Hola' },
    ]);
  });
  afterEach(() => {
    wa.cerrarArchivados();
    wa.desmontar();
  });

  it('LISTA_ARCHIVADOS elige solo la lista de archivados, y PANEL_LISTA_CHATS, también #pane-side', () => {
    expect(document.querySelectorAll(LISTA_ARCHIVADOS)).toHaveLength(1);
    const paneles = [...document.querySelectorAll(PANEL_LISTA_CHATS)];
    expect(paneles.map((p) => p.id || p.getAttribute('data-testid'))).toEqual(['pane-side', 'archived-chatlist']);
  });

  it('FILA_CHAT elige cada fila archivada y las de la lista principal, y nada más', () => {
    const filas = [...document.querySelectorAll(FILA_CHAT)];
    expect(filas).toHaveLength(wa.filas.length + wa.filasArchivadas.length);
    for (const fila of wa.filasArchivadas) expect(filas).toContain(fila);
    for (const fila of wa.filas) expect(filas).toContain(fila);
  });

  it('FILA_CHAT no elige las filas de «Nuevo chat» ni las de otros paneles', () => {
    wa.abrirNuevoChatObservado(['Ana', 'Luis']);
    for (const fila of wa.filasObservadas) expect(fila.matches(FILA_CHAT)).toBe(false);
    wa.cerrarNuevoChatObservado();
  });

  it('cada fila archivada se clasifica como en la lista principal: el nombre y la vista previa con su icono', () => {
    for (const fila of wa.filasArchivadas) {
      const { nombre, vistasPrevias } = clasificarFila(fila);
      expect(nombre?.getAttribute('data-prueba')).toBe('nombre-archivado');
      const externas = vistasPrevias.filter((v) => !vistasPrevias.some((o) => o !== v && o.contains(v)));
      expect(externas.map((v) => v.getAttribute('data-prueba'))).toEqual(['vista-archivado']);
    }
  });

  it('el marcador de filas de contacto no trata las filas archivadas como filas de contacto', () => {
    for (const fila of wa.filasArchivadas) expect(esFilaContacto(fila)).toBe(false);
  });
});
