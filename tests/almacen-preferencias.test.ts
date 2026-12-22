import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import {
  cambiarFuncionalidad,
  cambiarIntensidad,
  cambiarTema,
  leerPreferencias,
  observarPreferencias,
} from '@/almacenamiento/almacen-preferencias';
import { PREFERENCIAS_PREDETERMINADAS } from '@/almacenamiento/preferencias';

describe('almacén de preferencias', () => {
  beforeEach(() => {
    fakeBrowser.reset();
  });

  it('devuelve los valores predeterminados si no hay nada guardado', async () => {
    await expect(leerPreferencias()).resolves.toEqual(PREFERENCIAS_PREDETERMINADAS);
  });

  it('al actualizar desde 0.1.8 activa «Difuminar llamadas» si «Nombres» estaba activa, y después respeta el cambio del usuario', async () => {
    await fakeBrowser.storage.local.set({
      preferencias: {
        tema: 'oscuro',
        funcionalidades: {
          difuminarNombres: true,
          difuminarFotos: false,
          difuminarMensajesRecientes: false,
          difuminarMensajesConversacion: false,
          difuminarCampoEntrada: false,
          ocultarEscritura: false,
          verEstadosPrivado: false,
          ocultarEnLinea: false,
          restaurarMensajesEliminados: false,
        },
      },
    });
    expect((await leerPreferencias()).funcionalidades.difuminarLlamadas).toBe(true);
    await cambiarFuncionalidad('difuminarLlamadas', false);
    const guardadas = (await fakeBrowser.storage.local.get('preferencias'))['preferencias'] as { funcionalidades: Record<string, boolean> };
    expect(guardadas.funcionalidades['difuminarLlamadas']).toBe(false);
    expect((await leerPreferencias()).funcionalidades.difuminarLlamadas).toBe(false);
    expect((await leerPreferencias()).funcionalidades.difuminarNombres).toBe(true);
  });

  it('persiste la intensidad normalizada sin alterar lo demás', async () => {
    await cambiarFuncionalidad('difuminarNombres', true);
    await cambiarIntensidad(22);
    const guardadas = (await fakeBrowser.storage.local.get('preferencias'))['preferencias'] as { intensidad: number };
    expect(guardadas.intensidad).toBe(22);
    expect((await leerPreferencias()).funcionalidades.difuminarNombres).toBe(true);
    await cambiarIntensidad(45);
    expect((await leerPreferencias()).intensidad).toBe(30);
  });

  it('persiste el tema en storage.local', async () => {
    await cambiarTema('oscuro');
    await expect(leerPreferencias()).resolves.toMatchObject({ tema: 'oscuro' });
    const guardado = await fakeBrowser.storage.local.get('preferencias');
    expect(guardado['preferencias']).toMatchObject({ tema: 'oscuro' });
  });

  it('no utiliza storage.sync', async () => {
    await cambiarTema('claro');
    await expect(fakeBrowser.storage.sync.get(null)).resolves.toEqual({});
  });

  it('rechaza activar funcionalidades pendientes', async () => {
    await expect(cambiarFuncionalidad('ocultarEnLinea', true)).rejects.toThrow(/pendiente/);
    const preferencias = await leerPreferencias();
    expect(preferencias.funcionalidades.ocultarEnLinea).toBe(false);
  });

  it('persiste una funcionalidad disponible sin alterar las demás', async () => {
    await cambiarTema('oscuro');
    await cambiarFuncionalidad('difuminarFotos', true);
    const preferencias = await leerPreferencias();
    expect(preferencias.tema).toBe('oscuro');
    expect(preferencias.funcionalidades.difuminarFotos).toBe(true);
    expect(preferencias.funcionalidades.difuminarNombres).toBe(false);
  });

  it('no pierde cambios simultáneos', async () => {
    await Promise.all([
      cambiarFuncionalidad('difuminarNombres', true),
      cambiarFuncionalidad('difuminarFotos', true),
      cambiarFuncionalidad('difuminarCampoEntrada', true),
      cambiarTema('claro'),
    ]);
    const preferencias = await leerPreferencias();
    expect(preferencias.funcionalidades).toMatchObject({
      difuminarNombres: true,
      difuminarFotos: true,
      difuminarCampoEntrada: true,
    });
    expect(preferencias.tema).toBe('claro');
  });

  it('una escritura fallida no bloquea las siguientes', async () => {
    await expect(cambiarFuncionalidad('ocultarEscritura', true)).rejects.toThrow();
    await expect(cambiarFuncionalidad('difuminarNombres', true)).resolves.toMatchObject({
      funcionalidades: { difuminarNombres: true },
    });
  });

  it('normaliza datos manipulados en el almacenamiento', async () => {
    await fakeBrowser.storage.local.set({
      preferencias: { tema: '<script>', funcionalidades: { ocultarEnLinea: true, extra: true } },
    });
    await expect(leerPreferencias()).resolves.toEqual(PREFERENCIAS_PREDETERMINADAS);
  });

  it('notifica los cambios a los observadores', async () => {
    const observador = vi.fn();
    const dejarDeObservar = observarPreferencias(observador);
    await cambiarTema('oscuro');
    await vi.waitFor(() => {
      expect(observador).toHaveBeenCalledWith(expect.objectContaining({ tema: 'oscuro' }));
    });
    dejarDeObservar();
  });
});
