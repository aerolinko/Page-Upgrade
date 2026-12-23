import { leerResumen } from '../../lib/consultas.ts';
import { exigirUsuario } from '../../lib/sesion.ts';
import { PanelResumen } from '../../ui/PanelResumen';

export default async function ResumenPage() {
  await exigirUsuario();
  return <PanelResumen datos={await leerResumen()} />;
}
