/* =========================================================
   AVYNEXO
   SESIONES PERSISTENTES
========================================================= */

CREATE TABLE IF NOT EXISTS sesiones (
    session_id VARCHAR(128) NOT NULL,
    datos LONGTEXT NOT NULL,
    expira_en DATETIME(3) NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (session_id),
    KEY idx_sesiones_expira_en (expira_en)
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;
