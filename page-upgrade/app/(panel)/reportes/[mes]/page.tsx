import { redirect } from 'next/navigation';
import { leerResumen } from '../../../lib/consultas.ts';
import { mesDe } from '../../../lib/dominio.ts';
import { exigirUsuario } from '../../../lib/sesion.ts';
import { ReporteMes } from '../../../ui/ReporteMes';

export default async function ReporteMesPage({ params }: { params: Promise<{ mes: string }> }) {
  await exigirUsuario();
  const { mes } = await params;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) redirect('/reportes');
  const datos = await leerResumen();
  if (mes < mesDe(datos.desde) || mes > mesDe(datos.hoy)) redirect('/reportes');
  return <ReporteMes key={mes} datos={datos} inicial={mes} />;
}
