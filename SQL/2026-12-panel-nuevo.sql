-- Panel nuevo de Hielo Tía Ana. Aplicar UNA vez, primero en una copia de la base.
-- Solo agrega columnas opcionales: el sistema anterior sigue funcionando mientras tanto.
-- El sistema anterior no sabe de anulaciones: no anular nada hasta que esté apagado.

ALTER TABLE registrocompleto
    ADD COLUMN creado_por       VARCHAR(100) NULL,
    ADD COLUMN anulado_en       DATETIME     NULL,
    ADD COLUMN anulado_por      VARCHAR(100) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD COLUMN corrige_a        INT          NULL;

-- Arreglo 1: la meta se daba por alcanzada sumando el mismo mes de todos los años,
-- y comparando ventas contra la última meta aunque fuera de producción.
DROP TRIGGER IF EXISTS meta_conseguida;
DELIMITER $$
CREATE TRIGGER meta_conseguida
    AFTER INSERT ON registrocompleto
    FOR EACH ROW
BEGIN
    DECLARE v_id INT DEFAULT NULL;
    DECLARE v_meta DECIMAL(20, 0) DEFAULT NULL;
    DECLARE v_total DECIMAL(20, 0) DEFAULT 0;
    IF NEW.tipodemovimiento IN ('Venta', 'Produccion') THEN
        SET v_id = (SELECT MAX(m.meta_id) FROM meta m
                    WHERE m.tipo = NEW.tipodemovimiento
                      AND m.fecha_creacion < DATE_ADD(LAST_DAY(NEW.fecha_correcta), INTERVAL 1 DAY));
        SET v_meta = (SELECT m.meta FROM meta m WHERE m.meta_id = v_id);
        SET v_total = (SELECT SUM(r.cantidad) FROM registrocompleto r
                       WHERE r.tipodemovimiento = NEW.tipodemovimiento
                         AND r.anulado_en IS NULL
                         AND r.fecha_correcta BETWEEN DATE_FORMAT(NEW.fecha_correcta, '%Y-%m-01') AND LAST_DAY(NEW.fecha_correcta));
        IF v_meta IS NOT NULL AND v_total >= v_meta THEN
            UPDATE meta SET alcanzada = 1 WHERE meta_id = v_id;
        END IF;
    END IF;
END$$
DELIMITER ;

-- Arreglo 2: cada mes se renovaba solo la última meta, así que la de ventas o la de producción se quedaba sin renovar.
DROP EVENT IF EXISTS meta_mensual_auto;
DELIMITER $$
CREATE EVENT meta_mensual_auto
    ON SCHEDULE EVERY 1 MONTH
        STARTS TIMESTAMP(DATE_FORMAT(DATE_ADD(CURRENT_DATE, INTERVAL 1 MONTH), '%Y-%m-01'), '00:00:00')
    DO
    BEGIN
        INSERT INTO meta (meta, fecha_creacion, alcanzada, tipo)
        SELECT m.meta, CURRENT_TIMESTAMP, 0, m.tipo
        FROM meta m
                 JOIN (SELECT MAX(meta_id) AS id FROM meta GROUP BY tipo) u ON u.id = m.meta_id;
    END$$
DELIMITER ;
