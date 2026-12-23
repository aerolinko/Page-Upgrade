import { leerDistribuidores, leerResumen } from '../../lib/consultas.ts';
import { exigirUsuario } from '../../lib/sesion.ts';
import { Distribuidores } from '../../ui/Distribuidores';

export default async function DistribuidoresPage() {
  await exigirUsuario();
  const [lista, datos] = await Promise.all([leerDistribuidores(), leerResumen()]);
  return <Distribuidores lista={lista} datos={datos} />;
}
