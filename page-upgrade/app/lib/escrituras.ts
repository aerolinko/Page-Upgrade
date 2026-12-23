import type { PoolConnection, ResultSetHeader } from 'mysql2/promise';
import { consulta, hayAnulacion, pool, soloLectura, vigentes } from './db.ts';
import {
  ahoraEnCaracas, cantidadValida, claseDe, ErrorNegocio, exigirExistencia, leerEntrada, leerMotivo, MAX_CANTIDAD, nf,
  pesoDe, PESOS, PRODUCCION, VENTA, type Peso,
} from './dominio.ts';

const objeto = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null ? (x as Record<string, unknown>) : {});
const entero = (x: unknown): number => {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < 1) throw new ErrorNegocio('ID', 'Falta indicar cuál registro.');
  return x;
};

export function exigirEscritura(): void {
  if (soloLectura()) throw new ErrorNegocio('SOLO_LECTURA', 'Esta es una vista de prueba: no guarda nada.', 403);
}

/**
 * Hace pasar los cambios de existencia de uno en uno: dos ventas a la vez no pueden vender las mismas bolsas.
 * Si algo falla, no se guarda nada y el error llega a la pantalla.
 */
async function enOrden<T>(tarea: (cn: PoolConnection) => Promise<T>): Promise<T> {
  exigirEscritura();
  const cn = await pool().getConnection();
  let mio = false;
  try {
    const [l] = await consulta<{ ok: number | null }>("SELECT GET_LOCK('hielo_existencia', 5) AS ok", [], cn);
    mio = Number(l.ok) === 1;
    if (!mio) throw new ErrorNegocio('OCUPADO', 'Hay otro registro guardándose. Intenta de nuevo en unos segundos.', 503);
    await cn.beginTransaction();
    try {
      const r = await tarea(cn);
      await cn.commit();
      return r;
    } catch (e) {
      await cn.rollback();
      throw e;
    }
  } finally {
    if (mio) await cn.query("SELECT RELEASE_LOCK('hielo_existencia')").catch(() => undefined);
    cn.release();
  }
}

export async function existenciaDe(cn: PoolConnection, peso: Peso): Promise<number> {
  const [r] = await consulta<{ n: string | null }>(
    `SELECT SUM(CASE WHEN r.tipodemovimiento = 'Produccion' THEN r.cantidad ELSE 0 END)
          - SUM(CASE WHEN r.tipodemovimiento <> 'Produccion' THEN r.cantidad ELSE 0 END) AS n
     FROM registrocompleto r WHERE LOWER(r.peso) = ?${await vigentes()}`, [`${peso}kg`], cn);
  return Number(r?.n ?? 0);
}

async function insertar(cn: PoolConnection, m: { tipo: string; cantidad: number; peso: Peso; hora: string; fecha: string; distribuidorId: number | null }, usuario: string, corrige: number | null): Promise<number> {
  const col = ['tipodemovimiento', 'cantidad', 'peso', 'hora', 'fecha_correcta', 'cod_distribuidor'];
  const val: (string | number | null)[] = [m.tipo, m.cantidad, `${m.peso}kg`, m.hora, m.fecha, m.distribuidorId];
  if (await hayAnulacion()) { col.push('creado_por', 'corrige_a'); val.push(usuario, corrige); }
  const [r] = await cn.query<ResultSetHeader>(`INSERT INTO registrocompleto (${col.join(', ')}) VALUES (${col.map(() => '?').join(', ')})`, val);
  if (r.affectedRows !== 1) throw new Error('La base no guardó el movimiento');
  return r.insertId;
}

export async function registrar(x: unknown, usuario: string): Promise<{ id: number; existencia: number }> {
  const e = leerEntrada(x);
  return enOrden(async (cn) => {
    const antes = await existenciaDe(cn, e.peso), despues = antes + (e.tipo === PRODUCCION ? e.cantidad : -e.cantidad);
    exigirExistencia(antes, despues, e.peso);
    if (e.distribuidorId !== null) {
      const [d] = await consulta<{ activo: number }>('SELECT activo FROM distribuidor WHERE distribuidor_id = ?', [e.distribuidorId], cn);
      if (!d) throw new ErrorNegocio('COMPRADOR', 'Ese distribuidor no existe.', 404);
      if (Number(d.activo) !== 1) throw new ErrorNegocio('INACTIVO', 'Ese distribuidor está inactivo y no puede recibir ventas.', 409);
    }
    return { id: await insertar(cn, { ...e, ...ahoraEnCaracas() }, usuario, null), existencia: despues };
  });
}

interface Guardado { tipo: string; cantidad: number; peso: Peso; hora: string; fecha: string; distribuidorId: number | null }

async function anularEn(cn: PoolConnection, id: number, motivo: string, usuario: string): Promise<Guardado> {
  if (!(await hayAnulacion())) throw new ErrorNegocio('FALTA_MIGRACION', 'Para anular o corregir falta aplicar SQL/2026-12-panel-nuevo.sql en la base.', 409);
  const [m] = await consulta<Record<string, string | number | null>>(
    'SELECT tipodemovimiento, cantidad, peso, hora, fecha_correcta, cod_distribuidor, anulado_en FROM registrocompleto WHERE registro_id = ? FOR UPDATE', [id], cn);
  if (!m) throw new ErrorNegocio('NO_EXISTE', 'Ese movimiento no existe.', 404);
  if (m.anulado_en) throw new ErrorNegocio('YA_ANULADO', 'Ese movimiento ya estaba anulado.', 409);
  const peso = pesoDe(m.peso);
  if (!peso) throw new ErrorNegocio('PESO', 'Ese movimiento tiene un tamaño de bolsa desconocido.', 409);
  await cn.query('UPDATE registrocompleto SET anulado_en = NOW(), anulado_por = ?, motivo_anulacion = ? WHERE registro_id = ?', [usuario, motivo, id]);
  return {
    tipo: String(m.tipodemovimiento), cantidad: Number(m.cantidad), peso, hora: String(m.hora ?? ''),
    fecha: String(m.fecha_correcta).slice(0, 10), distribuidorId: m.cod_distribuidor === null ? null : Number(m.cod_distribuidor),
  };
}

export async function anular(x: unknown, usuario: string): Promise<null> {
  const o = objeto(x), id = entero(o.id), motivo = leerMotivo(o.motivo);
  return enOrden(async (cn) => {
    const antes = { 3: await existenciaDe(cn, 3), 6: await existenciaDe(cn, 6) };
    await anularEn(cn, id, motivo, usuario);
    for (const p of PESOS) exigirExistencia(antes[p], await existenciaDe(cn, p), p);
    return null;
  });
}

/** El original queda anulado y a la vista; el corregido conserva fecha, hora y comprador. */
export async function corregir(x: unknown, usuario: string): Promise<{ id: number }> {
  const o = objeto(x), id = entero(o.id), motivo = leerMotivo(o.motivo), peso = pesoDe(o.peso), cantidad = o.cantidad;
  if (!cantidadValida(cantidad)) throw new ErrorNegocio('CANTIDAD', `La cantidad debe ser un número entero entre 1 y ${nf(MAX_CANTIDAD)}.`);
  if (peso === null) throw new ErrorNegocio('PESO', 'Elige bolsas de 3 kg o de 6 kg.');
  return enOrden(async (cn) => {
    const antes = { 3: await existenciaDe(cn, 3), 6: await existenciaDe(cn, 6) };
    const m = await anularEn(cn, id, motivo, usuario);
    if (m.cantidad === cantidad && m.peso === peso) throw new ErrorNegocio('IGUAL', 'La cantidad y la bolsa son las mismas que ya tenía.');
    const nuevo = await insertar(cn, { ...m, cantidad, peso }, usuario, id);
    for (const p of PESOS) exigirExistencia(antes[p], await existenciaDe(cn, p), p);
    return { id: nuevo };
  });
}

export async function definirMeta(x: unknown): Promise<null> {
  exigirEscritura();
  const o = objeto(x), tipo = typeof o.tipo === 'string' ? claseDe(o.tipo) : 'O', meta = o.meta;
  if (tipo !== 'V' && tipo !== 'P') throw new ErrorNegocio('TIPO', 'Elige si la meta es de ventas o de producción.');
  if (typeof meta !== 'number' || !Number.isInteger(meta) || meta < 1 || meta > 1_000_000) throw new ErrorNegocio('META', 'La meta debe ser un número entero mayor que cero.');
  await pool().query('INSERT INTO meta (meta, tipo) VALUES (?, ?)', [meta, tipo === 'V' ? VENTA : PRODUCCION]);
  return null;
}

const nombre = (x: unknown, campo: string, obligatorio: boolean): string => {
  const s = typeof x === 'string' ? x.trim() : '';
  if ((obligatorio && !s) || s.length > 45) throw new ErrorNegocio('NOMBRE', `Revisa el ${campo}.`);
  return s;
};
const telefono = (x: unknown): string => {
  const s = typeof x === 'string' ? x.trim() : '';
  if (!/^[0-9+() -]{7,20}$/.test(s)) throw new ErrorNegocio('TELEFONO', 'Revisa el teléfono. Ejemplo: 04141234567.');
  return s;
};

export async function crearDistribuidor(x: unknown): Promise<null> {
  exigirEscritura();
  const o = objeto(x), cedula = typeof o.cedula === 'string' ? o.cedula.trim() : '';
  if (!/^[1-9][0-9]{3,8}$/.test(cedula)) throw new ErrorNegocio('CEDULA', 'La cédula va solo con números.');
  if (cedula === '1000') throw new ErrorNegocio('CEDULA', 'El 1000 está reservado para la tienda.');
  const v = [nombre(o.nombre1, 'primer nombre', true), nombre(o.nombre2, 'segundo nombre', false), nombre(o.apellido1, 'primer apellido', true), nombre(o.apellido2, 'segundo apellido', false), telefono(o.telefono)];
  if ((await consulta('SELECT 1 FROM distribuidor WHERE cedula = ?', [Number(cedula)])).length) throw new ErrorNegocio('REPETIDO', 'Ya existe un distribuidor con esa cédula.', 409);
  await pool().query('INSERT INTO distribuidor (cedula, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, telefono) VALUES (?, ?, ?, ?, ?, ?)', [Number(cedula), ...v]);
  return null;
}

export async function editarDistribuidor(x: unknown): Promise<null> {
  exigirEscritura();
  const o = objeto(x), id = entero(o.id);
  if (typeof o.activo !== 'boolean') throw new ErrorNegocio('ESTADO', 'Indica si está activo.');
  const [r] = await pool().query<ResultSetHeader>(
    'UPDATE distribuidor SET primer_nombre = ?, primer_apellido = ?, telefono = ?, activo = ? WHERE distribuidor_id = ?',
    [nombre(o.nombre1, 'primer nombre', true), nombre(o.apellido1, 'primer apellido', true), telefono(o.telefono), o.activo ? 1 : 0, id]);
  if (r.affectedRows !== 1) throw new ErrorNegocio('NO_EXISTE', 'Ese distribuidor no existe.', 404);
  return null;
}
