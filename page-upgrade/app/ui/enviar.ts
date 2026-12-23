/** Manda un cambio al servidor. Devuelve el mensaje de error, o null si de verdad se guardó. */
export async function enviar(url: string, datos: unknown, method: 'POST' | 'PATCH' = 'POST'): Promise<string | null> {
  try {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
    if (r.ok) return null;
    const e = (await r.json().catch(() => null)) as { mensaje?: string } | null;
    if (r.status === 401 && url !== '/api/login') window.location.href = `/?volver=${window.location.pathname}`;
    return e?.mensaje ?? 'No se guardó. Intenta de nuevo.';
  } catch {
    return 'No hay conexión. No se guardó.';
  }
}
