-- Consultas de solo lectura para encontrar datos afectados por los errores anteriores. No cambian nada.

-- Metas marcadas como alcanzadas cuyo mes, en realidad, no llegó.
SELECT m.meta_id, m.fecha_creacion, m.tipo, m.meta,
       (SELECT COALESCE(SUM(r.cantidad), 0) FROM registrocompleto r
        WHERE r.tipodemovimiento = m.tipo
          AND YEAR(r.fecha_correcta) = YEAR(m.fecha_creacion)
          AND MONTH(r.fecha_correcta) = MONTH(m.fecha_creacion)) AS total_real
FROM meta m
WHERE m.alcanzada = 1
HAVING total_real < m.meta;

-- Movimientos de 8 p.m. en adelante: su fecha pudo quedar un día adelantada.
SELECT registro_id, fecha_correcta, hora, tipodemovimiento, cantidad, peso
FROM registrocompleto
WHERE hora LIKE '08:%p%' OR hora LIKE '09:%p%' OR hora LIKE '10:%p%' OR hora LIKE '11:%p%'
ORDER BY registro_id DESC;

-- Existencia por tamaño de bolsa. Debe coincidir antes y después de aplicar 2026-12-panel-nuevo.sql.
SELECT LOWER(peso) AS peso,
       SUM(CASE WHEN tipodemovimiento = 'Produccion' THEN cantidad ELSE 0 END)
           - SUM(CASE WHEN tipodemovimiento <> 'Produccion' THEN cantidad ELSE 0 END) AS existencia
FROM registrocompleto
GROUP BY LOWER(peso);
