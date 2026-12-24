import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { Proveedores } from './ui/Proveedores';
import './globals.css';

// Las letras van en el proyecto: así la publicación no depende de que Google responda.
const texto = localFont({ src: './fuentes/roboto.woff2', weight: '400 700', variable: '--fuente-texto', display: 'swap' });
const titulo = localFont({ src: './fuentes/rubik.woff2', weight: '500 600', variable: '--fuente-titulo', display: 'swap' });

export const metadata: Metadata = { title: 'Hielo Tía Ana', description: 'Inventario, ventas y metas de Hielo Tía Ana' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${texto.variable} ${titulo.variable}`}>
      <body><Proveedores>{children}</Proveedores></body>
    </html>
  );
}
