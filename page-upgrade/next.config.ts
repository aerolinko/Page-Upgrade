import type { NextConfig } from 'next';

const ir = (source: string, destination: string) => ({ source, destination, permanent: false });

const nextConfig: NextConfig = {
  // Direcciones del panel anterior, por si alguien las tiene guardadas.
  redirects: async () => [ir('/dashboard', '/resumen'), ir('/manejo_de_inventario', '/registrar'), ir('/registros', '/movimientos'), ir('/instrucciones', '/ayuda')],
};

export default nextConfig;
