/* =========================================================
   AVYNEXO
   026 - PROTECCION DE CONFIRMACION ADMINISTRATIVA
========================================================= */

ALTER TABLE usuarios

ADD COLUMN IF NOT EXISTS intentos_confirmacion_admin
    SMALLINT UNSIGNED NOT NULL DEFAULT 0,

ADD COLUMN IF NOT EXISTS bloqueo_confirmacion_admin
    DATETIME NULL DEFAULT NULL;