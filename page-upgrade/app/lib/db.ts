import mysql, { type Pool, type PoolConnection, type RowDataPacket } from 'mysql2/promise';

type Valor = string | number | null;

/**
 * Las vistas previas de Vercel nunca escriben, para poder probar una rama contra la base real.
 * Con una base de prueba se puede permitir poniendo PERMITIR_ESCRITURA=1 solo en Preview.
 */
export const soloLectura = (): boolean =>
  process.env.SOLO_LECTURA === '1' || (process.env.VERCEL_ENV === 'preview' && process.env.PERMITIR_ESCRITURA !== '1');

const g = globalThis as unknown as { hieloPool?: Pool };

export function pool(): Pool {
  if (!g.hieloPool) {
    g.hieloPool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      database: process.env.DB_NAME,
      password: process.env.DB_PASS,
      port: Number(process.env.DB_PORT ?? 3306),
      connectionLimit: 5,
      dateStrings: true, // las fechas llegan como texto: ninguna zona horaria las mueve
    });
    // Segundo seguro: aunque hubiera un error en el código, MySQL rechaza cualquier escritura.
    if (soloLectura()) g.hieloPool.on('connection', (c) => { void c.query('SET SESSION TRANSACTION READ ONLY'); });
  }
  return g.hieloPool;
}

/** Los valores van siempre aparte, en `valores`; nunca pegados dentro del texto SQL. */
export async function consulta<T>(sql: string, valores: Valor[] = [], cn: Pool | PoolConnection = pool()): Promise<T[]> {
  const [filas] = await cn.query<RowDataPacket[]>(sql, valores);
  return filas as T[];
}

let anulacion = false;
/** ¿Ya se aplicó SQL/2026-12-panel-nuevo.sql? Mientras no, todo se puede ver pero no anular ni corregir. */
export async function hayAnulacion(): Promise<boolean> {
  if (!anulacion) {
    const r = await consulta(
      `SELECT 1 FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'registrocompleto' AND COLUMN_NAME = 'anulado_en'`,
    );
    anulacion = r.length > 0;
  }
  return anulacion;
}
export const vigentes = async (): Promise<string> => ((await hayAnulacion()) ? ' AND r.anulado_en IS NULL' : '');
