// @vitest-environment jsdom
/**
 * Deslizador del nivel de difuminado: ningún cambio de quien lo usa se pierde
 * aunque llegue antes de que el panel reciba el anterior ya guardado
 * (corrección en 0.1.10-beta.0). La intensidad guardada se controla desde la
 * prueba, así que no depende del tiempo.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SelectorIntensidad } from '@/ui/componentes/SelectorIntensidad';

function montar(inicial: number) {
  const alCambiar = vi.fn<(intensidad: number) => void>();
  const { rerender } = render(<SelectorIntensidad intensidad={inicial} alCambiar={alCambiar} />);
  const deslizador = screen.getByRole<HTMLInputElement>('slider', { name: 'Nivel de difuminado' });
  return {
    alCambiar,
    deslizador,
    mover: (valor: number) => fireEvent.change(deslizador, { target: { value: String(valor) } }),
    soltarTecla: () => fireEvent.keyUp(deslizador),
    /** Llega al panel una intensidad ya guardada. */
    llegaGuardada: (intensidad: number) => {
      rerender(<SelectorIntensidad intensidad={intensidad} alCambiar={alCambiar} />);
    },
  };
}

describe('SelectorIntensidad', () => {
  afterEach(() => {
    cleanup();
  });

  it('guarda la vuelta al valor anterior aunque aún no haya llegado el primer cambio', () => {
    const { alCambiar, deslizador, mover, soltarTecla, llegaGuardada } = montar(6);
    mover(30);
    soltarTecla();
    mover(6);
    soltarTecla();
    expect(alCambiar.mock.calls).toEqual([[30], [6]]);
    llegaGuardada(30);
    llegaGuardada(6);
    expect(deslizador.value).toBe('6');
  });

  it('un guardado que llega a mitad de otro cambio no lo pisa', () => {
    const { alCambiar, deslizador, mover, soltarTecla, llegaGuardada } = montar(6);
    mover(7);
    soltarTecla();
    mover(8);
    llegaGuardada(7);
    expect(deslizador.value).toBe('8');
    soltarTecla();
    expect(alCambiar.mock.calls).toEqual([[7], [8]]);
    llegaGuardada(8);
    expect(deslizador.value).toBe('8');
  });

  it('sin mover el deslizador, soltar una tecla o perder el foco no guarda nada', () => {
    const { alCambiar, deslizador, soltarTecla } = montar(12);
    soltarTecla();
    fireEvent.blur(deslizador);
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it('si el guardado falla, el valor se conserva y se vuelve a intentar al perder el foco', () => {
    const { alCambiar, deslizador, mover, soltarTecla } = montar(6);
    mover(20);
    soltarTecla();
    fireEvent.blur(deslizador);
    expect(deslizador.value).toBe('20');
    expect(alCambiar.mock.calls).toEqual([[20], [20]]);
  });
});
