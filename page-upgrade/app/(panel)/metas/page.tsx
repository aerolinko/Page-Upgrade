import { leerResumen } from '../../lib/consultas.ts';
import { exigirUsuario } from '../../lib/sesion.ts';
import { Metas } from '../../ui/Metas';

export default async function MetasPage() {
  await exigirUsuario();
  return <Metas datos={await leerResumen()} />;
}
