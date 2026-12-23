import { consulta, hayAnulacion, vigentes } from './db.ts';
import {
  ahoraEnCaracas, claseDe, horaDelDia, mesDe, nombreTipo, pesoDe, sumarDias, sumarMeses,
  type DatosResumen, type Distribuidor, type Fila, type Meta, type Movimiento, type Peso, type VentaHora,
} from './dominio.ts';

const MESES_VISIBLES = 24;

export async function leerDistribuidores(): Promise<Distribuidor[]> {
  const r = await consulta<Record<string, string | number | null>>(
    `SELECT distribuidor_id, cedula, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, telefono, fecha_contrato, activo
     FROM distribuidor ORDER BY primer_nombre, primer_apellido`,
  );
  return r.map((d) => ({
    id: Number(d.distribuidor_id), cedula: String(d.cedula ?? ''),
    nombre1: String(d.primer_nombre ?? ''), nombre2: String(d.segundo_nombre ?? ''),
    apellido1: String(d.primer_apellido ?? ''), apellido2: String(d.segundo_apellido ?? ''),
    telefono: String(d.telefono ?? ''), contrato: String(d.fecha_contrato ?? '').slice(0, 10), activo: Number(d.activo) === 1,
  }));
}

export async function leerMetas(): Promise<Meta[]> {
  const r = await consulta<{ meta_id: number; meta: number; tipo: string; fecha_creacion: string }>(
    'SELECT meta_id, meta, tipo, fecha_creacion FROM meta ORDER BY meta_id',
  );
  return r.map((m) => ({ id: Number(m.meta_id), meta: Number(m.meta), tipo: String(m.tipo), creada: String(m.fecha_creacion).slice(0, 10) }));
}

export async function leerResumen(): Promise<DatosResumen> {
  const hoy = ahoraEnCaracas().fecha, vivos = await vigentes(), limite = `${sumarMeses(mesDe(hoy), 1 - MESES_VISIBLES)}-01`;
  const [porDia, totales, horas, metas, distribuidores, ultimos] = await Promise.all([
    consulta<{ d: string; t: string; p: string; c: number | null; q: string }>(
      `SELECT r.fecha_correcta AS d, r.tipodemovimiento AS t, r.peso AS p, r.cod_distribuidor AS c, SUM(r.cantidad) AS q
       FROM registrocompleto r WHERE r.fecha_correcta >= ?${vivos}
       GROUP BY r.fecha_correcta, r.tipodemovimiento, r.peso, r.cod_distribuidor`, [limite]),
    consulta<{ t: string; p: string; q: string }>(
      `SELECT r.tipodemovimiento AS t, r.peso AS p, SUM(r.cantidad) AS q
       FROM registrocompleto r WHERE 1 = 1${vivos} GROUP BY r.tipodemovimiento, r.peso`),
    consulta<{ d: string; hora: string; p: string; c: number | null; q: number }>(
      `SELECT r.fecha_correcta AS d, r.hora AS hora, r.peso AS p, r.cod_distribuidor AS c, r.cantidad AS q
       FROM registrocompleto r WHERE r.tipodemovimiento = 'Venta' AND r.fecha_correcta > ? AND r.fecha_correcta <= ?${vivos}`,
      [sumarDias(hoy, -84), hoy]),
    leerMetas(),
    leerDistribuidores(),
    leerMovimientos({ tipo: 'todos', peso: 'ambos', buscar: '', anulados: false, pagina: 1 }, 5),
  ]);

  const filas: Fila[] = porDia.flatMap((f) => {
    const p = pesoDe(f.p);
    return p ? [{ d: String(f.d).slice(0, 10), t: claseDe(f.t), p, c: f.c ?? 0, q: Number(f.q) }] : [];
  });
  // Existencia de hoy con todos los movimientos, menos lo que ya está en las filas = existencia al empezar el periodo.
  const apertura: Record<Peso, number> = { 3: 0, 6: 0 };
  for (const t of totales) { const p = pesoDe(t.p); if (p) apertura[p] += (claseDe(t.t) === 'P' ? 1 : -1) * Number(t.q); }
  for (const f of filas) apertura[f.p] -= (f.t === 'P' ? 1 : -1) * f.q;

  const ventas: VentaHora[] = horas.flatMap((v) => {
    const p = pesoDe(v.p), h = horaDelDia(String(v.hora ?? ''));
    return p && h !== null ? [{ d: String(v.d).slice(0, 10), h, p, c: v.c ?? 0, q: Number(v.q) }] : [];
  });
  return {
    hoy, desde: filas.reduce((a, f) => (f.d < a ? f.d : a), hoy), apertura, filas, horas: ventas, metas,
    distribuidores: distribuidores.map((d) => ({ id: d.id, nombre: `${d.nombre1} ${d.apellido1}`.trim(), activo: d.activo })),
    ultimos: ultimos.filas,
  };
}

export interface FiltroMovimientos { tipo: 'todos' | 'produccion' | 'venta' | 'especial'; peso: 'ambos' | '3' | '6'; buscar: string; anulados: boolean; pagina: number }

export async function leerMovimientos(f: FiltroMovimientos, porPagina = 10): Promise<{ filas: Movimiento[]; total: number; entran: number; salen: number }> {
  const anulacion = await hayAnulacion(), v: (string | number)[] = [];
  let donde = '1 = 1';
  if (f.tipo === 'produccion') donde += " AND r.tipodemovimiento = 'Produccion'";
  if (f.tipo === 'venta') donde += " AND r.tipodemovimiento = 'Venta'";
  if (f.tipo === 'especial') donde += " AND r.tipodemovimiento NOT IN ('Produccion', 'Venta')";
  if (f.peso !== 'ambos') { donde += ' AND LOWER(r.peso) = ?'; v.push(`${f.peso}kg`); }
  if (anulacion && !f.anulados) donde += ' AND r.anulado_en IS NULL';
  const b = f.buscar.trim().slice(0, 60);
  if (b) {
    donde += ` AND CONCAT_WS(' ', DATE_FORMAT(r.fecha_correcta, '%d/%m/%Y'), r.tipodemovimiento, r.cantidad, r.hora,
      COALESCE(CONCAT_WS(' ', d.primer_nombre, d.primer_apellido, d.cedula), 'Tienda')) LIKE ?`;
    v.push(`%${b.replace(/[\\%_]/g, '\\$&')}%`);
  }
  const tablas = 'registrocompleto r LEFT JOIN distribuidor d ON d.distribuidor_id = r.cod_distribuidor';
  const viva = anulacion ? 'r.anulado_en IS NULL AND ' : '';
  const [[t], filas] = await Promise.all([
    consulta<{ n: number; entran: string | null; salen: string | null }>(
      `SELECT COUNT(*) AS n, SUM(CASE WHEN ${viva}r.tipodemovimiento = 'Produccion' THEN r.cantidad ELSE 0 END) AS entran,
              SUM(CASE WHEN ${viva}r.tipodemovimiento <> 'Produccion' THEN r.cantidad ELSE 0 END) AS salen
       FROM ${tablas} WHERE ${donde}`, v),
    consulta<Record<string, string | number | null>>(
      `SELECT r.registro_id, r.fecha_correcta, r.hora, r.tipodemovimiento, r.cantidad, r.peso, d.primer_nombre, d.primer_apellido
              ${anulacion ? ', r.creado_por, r.anulado_en, r.anulado_por, r.motivo_anulacion' : ''}
       FROM ${tablas} WHERE ${donde} ORDER BY r.registro_id DESC LIMIT ? OFFSET ?`,
      [...v, porPagina, (Math.max(1, f.pagina) - 1) * porPagina]),
  ]);
  return {
    total: Number(t.n), entran: Number(t.entran ?? 0), salen: Number(t.salen ?? 0),
    filas: filas.map((m) => ({
      id: Number(m.registro_id), fecha: String(m.fecha_correcta ?? '').slice(0, 10), hora: String(m.hora ?? ''),
      tipo: nombreTipo(String(m.tipodemovimiento)), cantidad: Number(m.cantidad), peso: pesoDe(m.peso) ?? 3,
      comprador: claseDe(String(m.tipodemovimiento)) !== 'V' ? '' : m.primer_nombre ? `${m.primer_nombre} ${m.primer_apellido ?? ''}`.trim() : 'Tienda',
      registro: String(m.creado_por ?? ''),
      anulado: m.anulado_en ? `${m.motivo_anulacion ?? ''} (${m.anulado_por ?? ''})` : null,
    })),
  };
}
