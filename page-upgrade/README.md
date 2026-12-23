# Hielo Tía Ana

Inventario, ventas y metas. Next.js, Material UI y MySQL.

## Empezar

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # reglas del negocio
npm run typecheck
```

| Variable | Para qué |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` | Conexión a MySQL |
| `JWT_KEY` | Firma de las sesiones. Al menos 32 letras al azar |
| `SOLO_LECTURA=1` | Bloquea toda escritura |
| `PERMITIR_ESCRITURA=1` | Solo en Preview y con una base de prueba: permite guardar en las vistas previas |
| `MEJORAR_CLAVES=1` | Pasa cada clave a scrypt cuando su dueño entra. Activar solo con el panel anterior ya apagado |

**Las vistas previas de Vercel no guardan nada.** El servidor rechaza los cambios y, además, abre las conexiones a MySQL en modo de solo lectura.

## Dónde está cada cosa

| Carpeta | Contiene |
|---|---|
| `app/lib/dominio.ts` | Reglas y cálculos, sin base de datos ni navegador |
| `app/lib/consultas.ts` | Todo lo que se lee de la base |
| `app/lib/escrituras.ts` | Todo lo que se guarda, con sus reglas |
| `app/lib/sesion.ts`, `ruta.ts` | Quién es y qué puede hacer |
| `app/ui` | Pantallas y gráficas |
| `app/(panel)`, `app/api` | Páginas y rutas |
| `../SQL` | Cambios a la base y consultas para revisar datos |

`proxy.ts` solo manda al inicio a quien no tiene sesión. Los permisos se revisan en cada página y en cada ruta.

## Pasar a producción

1. Probar `SQL/2026-12-panel-nuevo.sql` en una copia. La existencia debe dar igual antes y después (última consulta de `SQL/revisar-datos.sql`).
2. Aplicarlo en la base real. Solo agrega columnas opcionales, así que el panel anterior sigue funcionando.
3. Unir la rama a `main`.

Sin el paso 2 el panel nuevo lee y registra, pero no deja anular ni corregir.

## Imágenes de la ayuda

`page-upgrade/public/ayuda` tiene una imagen clara y una oscura por cada punto de la página de Ayuda. Las hace `tests/capturas.mjs` con el panel real y datos inventados, desde el flujo "Imágenes de la ayuda" de GitHub Actions. Si cambia una pantalla, se corre de nuevo, se descarga "capturas" y se reemplazan los archivos. Los tamaños están en `app/ui/ayuda-medidas.ts`.
