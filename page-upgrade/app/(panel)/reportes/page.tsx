import { leerResumen } from '../../lib/consultas.ts';
import { exigirUsuario } from '../../lib/sesion.ts';
import { Reportes } from '../../ui/Reportes';

export default async function ReportesPage({ searchParams }: { searchParams: Promise<{ anio?: string | string[] }> }) {
  await exigirUsuario();
  const [{ anio }, datos] = await Promise.all([searchParams, leerResumen()]);
  return <Reportes datos={datos} pedido={typeof anio === 'string' ? anio : ''} />;
}
