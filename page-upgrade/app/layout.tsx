import type { Metadata } from 'next';
import { Roboto, Rubik } from 'next/font/google';
import type { ReactNode } from 'react';
import { Proveedores } from './ui/Proveedores';
import './globals.css';

const texto = Roboto({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--fuente-texto', display: 'swap' });
const titulo = Rubik({ subsets: ['latin'], weight: ['500', '600'], variable: '--fuente-titulo', display: 'swap' });

export const metadata: Metadata = { title: 'Hielo Tía Ana', description: 'Inventario, ventas y metas de Hielo Tía Ana' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${texto.variable} ${titulo.variable}`}>
      <body><Proveedores>{children}</Proveedores></body>
    </html>
  );
}
