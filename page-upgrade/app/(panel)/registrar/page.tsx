import { leerResumen } from '../../lib/consultas.ts';
import { Resumen } from '../../lib/dominio.ts';
import { exigirUsuario } from '../../lib/sesion.ts';
import { Registrar } from '../../ui/Registrar';

export default async function RegistrarPage() {
  await exigirUsuario();
  const datos = await leerResumen(), r = new Resumen(datos);
  return <Registrar existencia={{ 3: r.existencia('3'), 6: r.existencia('6') }} distribuidores={datos.distribuidores.filter((d) => d.activo)} />;
}
