import { redirect } from 'next/navigation';
import { usuarioActual } from './lib/sesion.ts';
import { Entrar } from './ui/Entrar';

export default async function Inicio({ searchParams }: { searchParams: Promise<{ volver?: string | string[] }> }) {
  const { volver } = await searchParams;
  // Solo rutas de este mismo sitio: '/resumen' sí, '//otro.com' o 'https://…' no.
  const destino = typeof volver === 'string' && /^\/[a-z]/.test(volver) ? volver : '/resumen';
  // Si la base no responde, igual se muestra el formulario; el aviso sale al intentar entrar.
  const dentro = await usuarioActual().catch(() => null);
  if (dentro) redirect(destino);
  return <Entrar destino={destino} vencida={typeof volver === 'string'} />;
}
