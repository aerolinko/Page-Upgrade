import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ahoraEnCaracas, claseDe, diasEntre, ErrorNegocio, exigirExistencia, horaDelDia, leerEntrada, metaDe, nf, pesoDe, Resumen, sumarDias, sumarMeses,
  type DatosResumen, type Fila,
} from '../app/lib/dominio.ts';
import { claveCorrecta, crearClave } from '../app/lib/clave.ts';

const f = (d: string, t: Fila['t'], p: Fila['p'], q: number, c = 0): Fila => ({ d, t, p, q, c });
const datos = (filas: Fila[], x: Partial<DatosResumen> = {}): Resumen =>
  new Resumen({ hoy: '2026-08-15', desde: '2025-08-01', apertura: { 3: 100, 6: 200 }, filas, horas: [], metas: [], distribuidores: [], ultimos: [], ...x });
const negocio = (codigo: string) => (e: unknown) => e instanceof ErrorNegocio && e.codigo === codigo;

test('una venta de las 8:30 p.m. en Venezuela queda en el mismo día', () => {
  assert.deepEqual(ahoraEnCaracas(new Date('2026-12-23T00:30:00Z')), { fecha: '2026-12-22', hora: '08:30 p.m.' });
  assert.deepEqual(ahoraEnCaracas(new Date('2026-12-23T04:05:00Z')), { fecha: '2026-12-23', hora: '12:05 a.m.' });
  assert.deepEqual(ahoraEnCaracas(new Date('2026-12-23T16:00:00Z')), { fecha: '2026-12-23', hora: '12:00 p.m.' });
});

test('fechas y horas', () => {
  assert.equal(sumarDias('2026-02-28', 1), '2026-03-01');
  assert.equal(diasEntre('2026-12-31', '2027-01-01'), 1);
  assert.equal(sumarMeses('2026-01', -1), '2025-12');
  assert.deepEqual(['08:56 p.m.', '12:10 a.m.', '12:10 p.m.', '9:00 a.m.', 'nada'].map(horaDelDia), [20, 0, 12, 9, null]);
});

test('textos de la base escritos de varias formas', () => {
  assert.deepEqual(['Produccion', 'PRODUCCIÓN', 'venta', 'Bolsa defectuosa', 'Evento/Regalo'].map(claseDe), ['P', 'P', 'V', 'D', 'O']);
  assert.deepEqual(['3kg', '6Kg', '6 kg', '5kg', null].map(pesoDe), [3, 6, 6, null, null]);
  assert.equal(nf(-1234567), '−1.234.567');
});

test('lo que llega del navegador se revisa en el servidor', () => {
  const bien = { tipo: 'Venta', peso: 3, cantidad: 20, distribuidorId: null };
  assert.deepEqual(leerEntrada(bien), bien);
  assert.throws(() => leerEntrada({ ...bien, cantidad: 1001 }), negocio('CANTIDAD'));
  assert.throws(() => leerEntrada({ ...bien, cantidad: 2.5 }), negocio('CANTIDAD'));
  assert.throws(() => leerEntrada({ ...bien, cantidad: '20' }), negocio('CANTIDAD'));
  assert.throws(() => leerEntrada({ ...bien, tipo: "x'; DROP TABLE meta" }), negocio('TIPO'));
  assert.throws(() => leerEntrada({ ...bien, distribuidorId: '1 OR 1=1' }), negocio('COMPRADOR'));
  assert.throws(() => leerEntrada(null), negocio('TIPO'));
  // nada se supone: si falta el tamaño o el comprador, no se guarda
  assert.throws(() => leerEntrada({ tipo: 'Venta', cantidad: 20, distribuidorId: null }), negocio('PESO'));
  assert.throws(() => leerEntrada({ tipo: 'Venta', peso: 3, cantidad: 20 }), negocio('COMPRADOR'));
});

test('no se vende más de lo que hay', () => {
  assert.doesNotThrow(() => exigirExistencia(10, 0, 3));
  assert.throws(() => exigirExistencia(10, -1, 3), negocio('SIN_EXISTENCIA'));
  assert.doesNotThrow(() => exigirExistencia(-20, -5, 3)); // corregir un negativo viejo sí se permite
});

test('la existencia separa 3 kg y 6 kg, y todo lo que no es producción sale', () => {
  const r = datos([f('2026-08-10', 'P', 3, 50), f('2026-08-11', 'V', 3, 30), f('2026-08-11', 'D', 3, 5), f('2026-08-12', 'O', 6, 10)]);
  assert.deepEqual([r.existencia('3'), r.existencia('6'), r.existencia()], [115, 190, 305]);
  assert.equal(r.existencia('3', '2026-08-10'), 150);
});

test('la meta cuenta solo su mes y su año, y no mezcla ventas con producción', () => {
  const metas = [
    { id: 1, meta: 500, tipo: 'Venta', creada: '2026-07-01' },
    { id: 2, meta: 600, tipo: 'Venta', creada: '2026-08-01' },
    { id: 3, meta: 900, tipo: 'Produccion', creada: '2026-08-02' },
  ];
  const r = datos([f('2025-08-10', 'V', 3, 400), f('2026-08-10', 'V', 3, 300)], { metas });
  assert.equal(r.delMes('V', '2026-08'), 300); // antes sumaba también 2025 y daba 700
  assert.equal(metaDe(metas, '2026-08', 'Venta')?.meta, 600);
  assert.equal(metaDe(metas, '2026-07', 'Venta')?.meta, 500);
  assert.equal(metaDe(metas, '2026-09', 'Venta')?.meta, 600); // si un mes no se renovó, sigue la anterior
  assert.equal(metaDe(metas, '2026-06', 'Venta'), null);
});

test('un distribuidor inactivo no se pierde del total', () => {
  const r = datos([f('2026-08-10', 'V', 3, 40, 7), f('2026-08-10', 'V', 6, 10)], { distribuidores: [{ id: 7, nombre: 'Ana', activo: false }] });
  assert.equal(r.compradores('2026-08', 'ambos', true).reduce((s, d) => s + d.ahora, 0), r.delMes('V', '2026-08'));
});

test('las cuentas del mes cuadran', () => {
  const r = datos([f('2026-07-30', 'P', 6, 70), f('2026-08-01', 'P', 3, 50), f('2026-08-03', 'V', 6, 20), f('2026-08-04', 'D', 3, 2)]), c = r.cuentas('2026-08');
  assert.equal(c.inicio, 370);
  assert.equal(c.inicio + c.P - c.V - c.D - c.O, c.cierre);
});

test('las claves actuales siguen sirviendo y el formato nuevo cabe en la columna', () => {
  const vieja = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'; // SHA-256 de "1234"
  assert.equal(claveCorrecta('1234', vieja), true);
  assert.equal(claveCorrecta('12345', vieja), false);
  const nueva = crearClave('1234');
  assert.ok(nueva.length <= 64);
  assert.equal(claveCorrecta('1234', nueva), true);
  assert.equal(claveCorrecta('4321', nueva), false);
});

test('un periodo de años se agrupa por mes y no pierde nada', () => {
  const r = datos([f('2024-02-29', 'P', 3, 10), f('2025-06-15', 'V', 3, 4), f('2026-08-15', 'P', 6, 7)], { desde: '2024-01-15' }), t = r.flujo('2024-01-15', '2026-08-15', 'ambos');
  assert.equal(t.length, 32);
  assert.deepEqual([t[0].b, t[1].a, t[1].b, t[31].b, t[1].nombre], ['2024-01-31', '2024-02-01', '2024-02-29', '2026-08-15', 'feb 24']);
  assert.deepEqual([t.reduce((s, x) => s + x.entra, 0), t.reduce((s, x) => s + x.ventas, 0)], [17, 4]);
  assert.equal(r.meses()[0], '2024-01');
});
