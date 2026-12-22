import { describe, expect, it } from 'vitest';
import { DESENFOQUE, VARIABLE_DESENFOQUE, atributoRevelado, generarHojaEstilos } from '@/nucleo/difuminado/hoja-estilos';

describe('generarHojaEstilos', () => {
  it('genera una regla de difuminado y otra de revelado', () => {
    const css = generarHojaEstilos(
      [{ contenedor: '.fila', objetivo: '.nombre', revelarConFoco: true }],
      'prueba',
    );
    expect(css).toContain(':is(.fila) :is(.nombre)');
    expect(css).toContain('filter: blur(var(--veilix-desenfoque, 6px)) !important');
    expect(css).toContain(':is(.fila):is(:hover, :focus-visible, :has(:focus-visible)) :is(.nombre)');
    expect(css).toContain(`:root[${atributoRevelado('prueba')}] :is(.fila) :is(.nombre)`);
    expect(css).toContain('filter: none !important');
  });

  it('no revela con el foco cuando revelarConFoco es falso', () => {
    const css = generarHojaEstilos([{ contenedor: '.editor', objetivo: null, revelarConFoco: false }], 'x');
    expect(css).toContain(':is(.editor):is(:hover)');
    expect(css).not.toContain('focus');
  });

  it('solo anima el revelado y respeta la reducción de movimiento', () => {
    const css = generarHojaEstilos([{ contenedor: '.a', objetivo: null, revelarConFoco: true }], 'x');
    const [difuminado] = css.split('\n\n');
    expect(difuminado).not.toContain('transition');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('difumina con la variable de intensidad común, con 6 px si falta', () => {
    const css = generarHojaEstilos(
      [
        { contenedor: '.a', objetivo: null, revelarConFoco: true },
        { contenedor: '.video', objetivo: 'canvas', revelarConFoco: true },
      ],
      'x',
    );
    const [difuminado, revelado] = css.split('\n\n');
    expect(DESENFOQUE).toBe('6px');
    expect(VARIABLE_DESENFOQUE).toBe('--veilix-desenfoque');
    expect(difuminado).toBe(':is(.a),\n:is(.video) :is(canvas) {\n  filter: blur(var(--veilix-desenfoque, 6px)) !important;\n}');
    expect(revelado).toContain('filter: none !important');
  });

  it('usa atributos de revelado distintos por módulo', () => {
    expect(atributoRevelado('nombres')).not.toBe(atributoRevelado('fotos'));
  });
});
