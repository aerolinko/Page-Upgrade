'use client';

import createCache, { type EmotionCache } from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { useServerInsertedHTML } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { tema } from './tema';

function crearRegistro(): { cache: EmotionCache; vaciar: () => string[] } {
  const cache = createCache({ key: 'mui', prepend: true });
  cache.compat = true;
  const insertar = cache.insert;
  let nuevos: string[] = [];
  cache.insert = (...args) => {
    if (cache.inserted[args[1].name] === undefined) nuevos.push(args[1].name);
    return insertar(...args);
  };
  return { cache, vaciar: () => { const n = nuevos; nuevos = []; return n; } };
}

/** Manda los estilos de Material UI junto con el HTML del servidor, para que la página no parpadee sin estilo. */
export function Proveedores({ children }: { children: ReactNode }) {
  const [{ cache, vaciar }] = useState(crearRegistro);
  useServerInsertedHTML(() => {
    const nombres = vaciar();
    if (!nombres.length) return null;
    const css = nombres.map((n) => cache.inserted[n]).filter((x) => typeof x === 'string').join('');
    return <style key={cache.key} data-emotion={`${cache.key} ${nombres.join(' ')}`} dangerouslySetInnerHTML={{ __html: css }} />;
  });
  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={tema}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
