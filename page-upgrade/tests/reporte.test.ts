import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Resumen, type DatosResumen, type Fila } from '../app/lib/dominio.ts';
import { anchoTexto, Pdf } from '../app/lib/pdf.ts';
import { nombreArchivo, pdfDelMes } from '../app/lib/reporte-pdf.ts';
import { fichaAnio, fichaMes } from '../app/lib/reporte.ts';

const f = (d: string, t: Fila['t'], p: Fila['p'], q: number, c = 0): Fila => ({ d, t, p, q, c });
const FILAS = [
  f('2025-12-10', 'P', 3, 500), f('2025-12-20', 'V', 3, 100),
  f('2026-01-05', 'V', 3, 50, 1), f('2026-01-20', 'V', 6, 60), f('2026-01-21', 'D', 6, 4), f('2026-01-22', 'O', 3, 1),
  f('2026-02-03', 'V', 6, 80, 1), f('2026-02-20', 'P', 6, 40),
];
const hacer = (x: Partial<DatosResumen> = {}): Resumen => new Resumen({
  hoy: '2026-02-10', desde: '2025-12-10', apertura: { 3: 0, 6: 300 }, filas: FILAS, horas: [],
  metas: [{ id: 1, meta: 120, tipo: 'Venta', creada: '2026-01-01' }], distribuidores: [{ id: 1, nombre: 'José (Peña) \\ Ñu', activo: true }], ultimos: [], ...x,
});
const leer = (b: Uint8Array): string => Buffer.from(b).toString('latin1');

test('el reporte de un mes cerrado cuadra', () => {
  const x = fichaMes(hacer(), '2026-01');
  assert.equal(x.titulo, 'Enero cerró con 110 bolsas vendidas');
  assert.equal(x.nota, 'No se logró la meta de 120: faltaron 10. Vendió 10 % más que diciembre.');
  assert.deepEqual(x.cifras.map((c) => [c.ahora, c.antes]), [[110, 100], [0, 500], [5, 0], [585, 700]]);
  assert.equal(x.acumulado.length, 32);
  assert.equal(x.acumulado[31], 110);
  assert.equal(x.compradores.reduce((s, c) => s + c.ahora, 0), 110);
});

test('el mes en curso se compara a la misma fecha, y el primero no se compara', () => {
  const x = fichaMes(hacer(), '2026-02');
  assert.equal(x.titulo, 'Febrero va por 80 bolsas vendidas');
  assert.equal(x.nota, 'La meta es de 120: faltan 40. Lleva 60 % más que enero a la misma fecha.');
  assert.equal(x.acumulado.length, 11);
  const p = fichaMes(hacer(), '2025-12');
  assert.equal(p.previo, null);
  assert.equal(p.nota, 'No tiene meta de ventas.');
  assert.ok(p.cifras.every((c) => c.antes === null));
});

test('el año reúne sus meses, del más reciente al más viejo', () => {
  const a = fichaAnio(hacer(), '2026');
  assert.equal(a.titulo, '190 bolsas vendidas en 2026');
  assert.deepEqual(a.meses.map((m) => [m.mes, m.vendido, m.estado, m.nota]), [['2026-02', 80, 'En curso', 'Van 10 de 28 días'], ['2026-01', 110, 'No lograda', '10 % más que diciembre']]);
  assert.equal(a.nota, 'Se logró la meta en 0 de 1 mes cerrado.');
  assert.equal(fichaAnio(hacer(), '2025').meses[0].estado, null);
});

test('el PDF está bien formado y dice lo mismo que la pantalla', () => {
  const s = leer(pdfDelMes(hacer(), '2026-01')), tabla = Number(/startxref\n(\d+)/.exec(s)?.[1]);
  assert.ok(s.startsWith('%PDF-1.4') && s.endsWith('%%EOF\n'));
  assert.equal(s.slice(tabla, tabla + 4), 'xref');
  [...s.slice(tabla).matchAll(/^(\d{10}) 00000 n /gm)].forEach((m, i) => assert.ok(s.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)));
  for (const m of s.matchAll(/\/Length (\d+) >>\nstream\n/g)) assert.equal(s.slice(m.index + m[0].length + Number(m[1]), m.index + m[0].length + Number(m[1]) + 10), '\nendstream');
  assert.ok(s.includes('(Enero cerr\\363 con 110 bolsas vendidas)'));
  assert.ok(s.includes('(Jos\\351 \\(Pe\\361a\\) \\\\ \\321u)')); // tildes, paréntesis y barras no rompen el archivo
  assert.equal(nombreArchivo('2026-01'), 'Reporte enero 2026 - Hielo Tia Ana.pdf');
  assert.doesNotMatch(s, /NaN|undefined|Infinity/);
});

test('el PDF pasa a otra hoja si hay muchos compradores, y aguanta un mes sin ventas', () => {
  const distribuidores = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, nombre: `Persona ${i + 1}`, activo: true }));
  const s = leer(pdfDelMes(hacer({ distribuidores, filas: distribuidores.map((d) => f('2026-01-05', 'V', 3, 10 + d.id, d.id)) }), '2026-01'));
  assert.match(s, /\/Count 2/);
  assert.ok(s.includes('(Persona 1)') && s.includes('(Persona 40)') && s.includes('gina 2 de 2)'));
  assert.ok(leer(pdfDelMes(hacer({ filas: [], metas: [] }), '2026-01')).includes('(No hubo ventas.)'));
});

test('los textos se miden y se parten en líneas', () => {
  assert.ok(anchoTexto('mmm') > anchoTexto('iii'));
  assert.ok(anchoTexto('a', 10, true) >= anchoTexto('a', 10));
  assert.ok(new Pdf().parrafo(0, 0, 60, 'una frase bastante más larga que la línea') > 25);
});
