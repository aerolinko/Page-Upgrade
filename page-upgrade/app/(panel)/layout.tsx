import type { ReactNode } from 'react';
import { hayAnulacion, soloLectura } from '../lib/db.ts';
import { exigirUsuario } from '../lib/sesion.ts';
import { Armazon } from '../ui/Armazon';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  return <Armazon usuario={u.usuario} rol={u.rol} soloLectura={soloLectura()} anulacion={await hayAnulacion()}>{children}</Armazon>;
}
