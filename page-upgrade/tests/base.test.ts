// Prueba contra un MySQL de verdad. Solo corre si TEST_MYSQL=1 (lo pone GitHub Actions); borra y crea sus tablas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ErrorNegocio, Resumen } from '../app/lib/dominio.ts';

const activa = process.env.TEST_MYSQL === '1' && process.env.DB_NAME === 'hielo_prueba';
const negocio = (codigo: string) => (e: unknown) => e instanceof ErrorNegocio && e.codigo === codigo;

test('base de datos', { skip: !activa }, async (t) => {
  const { pool, consulta } = await import('../app/lib/db.ts');
  const { leerAnios, leerResumen, leerMovimientos } = await import('../app/lib/consultas.ts');
  const w = await import('../app/lib/escrituras.ts');
  const correr = async (sql: string) => { await pool().query(sql); };
  /** Corre un archivo .sql con sus DELIMITER, como lo haría el cliente de MySQL. */
  const archivo = async (ruta: string) => {
    let fin = ';', acum = '';
    for (const linea of readFileSync(new URL(ruta, import.meta.url), 'utf8').split('\n')) {
      if (/^\s*--/.test(linea)) continue;
      const d = /^DELIMITER (\S+)/.exec(linea);
      if (d) { fin = d[1]; continue; }
      acum += `${linea}\n`;
      if (acum.trimEnd().endsWith(fin)) { const s = acum.trimEnd().slice(0, -fin.length).trim(); acum = ''; if (s) await correr(s); }
    }
  };
  const stock = async () => { const r = new Resumen(await leerResumen()); return [r.existencia('3'), r.existencia('6')]; };

  t.before(async () => {
    for (const x of ['registrocompleto', 'meta', 'distribuidor']) await correr(`DROP TABLE IF EXISTS ${x}`);
    await correr('CREATE TABLE distribuidor (distribuidor_id INT AUTO_INCREMENT PRIMARY KEY, cedula INT NOT NULL UNIQUE, primer_nombre VARCHAR(45), segundo_nombre VARCHAR(45), primer_apellido VARCHAR(45), segundo_apellido VARCHAR(45), telefono VARCHAR(20), fecha_contrato TIMESTAMP DEFAULT CURRENT_TIMESTAMP, activo BOOLEAN DEFAULT 1)');
    await correr('CREATE TABLE registrocompleto (registro_id INT AUTO_INCREMENT PRIMARY KEY, tipodemovimiento VARCHAR(45), cantidad INT, peso VARCHAR(10), hora VARCHAR(20), fecha_correcta DATE, cod_distribuidor INT NULL)');
    await correr('CREATE TABLE meta (meta_id INT AUTO_INCREMENT PRIMARY KEY, meta INT, fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP, alcanzada BOOLEAN DEFAULT 0, tipo VARCHAR(45))');
  });
  t.after(async () => { await pool().end(); });

  await t.test('lee y registra antes de aplicar la migración', async () => {
    await w.registrar({ tipo: 'Produccion', peso: 3, cantidad: 100, distribuidorId: null }, 'ana');
    await correr("INSERT INTO registrocompleto (tipodemovimiento, cantidad, peso, hora, fecha_correcta) VALUES ('Produccion', 50, '6Kg', '08:00 a.m.', '2025-08-15')");
    assert.deepEqual(await stock(), [100, 50]);
    await assert.rejects(w.anular({ id: 1, motivo: 'prueba' }, 'ana'), negocio('FALTA_MIGRACION'));
  });

  await t.test('la migración no cambia la existencia', async () => {
    await archivo('../../SQL/2026-12-panel-nuevo.sql');
    assert.deepEqual(await stock(), [100, 50]);
  });

  await t.test('dos ventas a la vez no venden las mismas bolsas', async () => {
    const venta = { tipo: 'Venta', peso: 3, cantidad: 60, distribuidorId: null };
    const r = await Promise.allSettled([w.registrar(venta, 'ana'), w.registrar(venta, 'luis')]);
    assert.deepEqual(r.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
    assert.deepEqual(await stock(), [40, 50]);
  });

  await t.test('distribuidores: inactivo no compra y las comillas no rompen nada', async () => {
    const d = { cedula: '10001', nombre1: "D'Angelo", nombre2: '', apellido1: 'Peña', apellido2: '', telefono: '04145550100' };
    await w.crearDistribuidor(d);
    await assert.rejects(w.crearDistribuidor(d), negocio('REPETIDO'));
    await w.registrar({ tipo: 'Venta', peso: 6, cantidad: 5, distribuidorId: 1 }, 'ana');
    await w.editarDistribuidor({ id: 1, nombre1: "D'Angelo", apellido1: 'Peña', telefono: '04145550100', activo: false });
    await assert.rejects(w.registrar({ tipo: 'Venta', peso: 6, cantidad: 5, distribuidorId: 1 }, 'ana'), negocio('INACTIVO'));
    const m = await leerMovimientos({ tipo: 'todos', peso: 'ambos', mes: 0, anio: 0, buscar: "d'angelo", anulados: true, pagina: 1 });
    assert.equal(m.total, 1);
    assert.equal(m.filas[0].comprador, "D'Angelo Peña");
  });

  await t.test('anular y corregir dejan rastro y respetan la existencia', async () => {
    await assert.rejects(w.anular({ id: 1, motivo: 'no fue' }, 'ana'), negocio('SIN_EXISTENCIA')); // ya se vendió parte
    assert.deepEqual(await stock(), [40, 45]); // el rechazo no guardó nada
    const [v] = await consulta<{ id: number }>("SELECT registro_id AS id FROM registrocompleto WHERE tipodemovimiento = 'Venta' AND peso = '3kg'");
    await w.corregir({ id: v.id, cantidad: 50, peso: 3, motivo: 'error de conteo' }, 'ana');
    assert.deepEqual(await stock(), [50, 45]);
    const m = await leerMovimientos({ tipo: 'venta', peso: '3', mes: 0, anio: 0, buscar: '', anulados: true, pagina: 1 });
    assert.equal(m.filas.length, 2);
    assert.match(m.filas[1].anulado ?? '', /error de conteo \(ana\)/);
  });

  await t.test('la meta ya no se cumple con ventas de otro año', async () => {
    const venta = (q: number, d: string) => pool().query("INSERT INTO registrocompleto (tipodemovimiento, cantidad, peso, hora, fecha_correcta) VALUES ('Venta', ?, '6kg', '09:00 a.m.', ?)", [q, d]);
    const lograda = async () => Number((await consulta<{ a: number }>('SELECT alcanzada AS a FROM meta WHERE meta_id = 1'))[0].a);
    await correr("INSERT INTO meta (meta, tipo, fecha_creacion) VALUES (100, 'Venta', '2026-03-01'), (5, 'Produccion', '2026-03-02')");
    await venta(90, '2025-03-10');
    await venta(20, '2026-03-10');
    assert.equal(await lograda(), 0);
    await venta(80, '2026-03-11');
    assert.equal(await lograda(), 1);
  });

  await t.test('mes y año se filtran juntos o por separado', async () => {
    const n = async (mes: number, anio: number) => (await leerMovimientos({ tipo: 'todos', peso: 'ambos', mes, anio, buscar: '', anulados: false, pagina: 1 })).total;
    assert.deepEqual([await n(3, 2025), await n(3, 2026), await n(0, 2025)], [1, 2, 2]);
    assert.ok((await n(3, 0)) >= 3);
    assert.ok((await leerAnios()).includes(2025));
  });
});
