
/* =========================================================
   AVYNEXO
   024 - TRANSFERENCIA SEGURA DE LOGIN ENTRE DOMINIOS

   Los códigos originales nunca se guardan.
   Solo se almacena su hash SHA-256.

   Cada código:
   - Pertenece a un usuario y una agencia.
   - Tiene vencimiento.
   - Solo puede consumirse una vez.
========================================================= */

CREATE TABLE IF NOT EXISTS transferencias_login_agencia (

    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,

    usuario_id INT UNSIGNED NOT NULL,

    agencia_id INT UNSIGNED NOT NULL,

    token_hash CHAR(64)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,

    fecha_expiracion DATETIME(3) NOT NULL,

    fecha_consumo DATETIME(3) NULL,

    fecha_creacion DATETIME(3)
        NOT NULL
        DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (id),

    UNIQUE KEY uk_transferencia_token (
        token_hash
    ),

    KEY idx_transferencia_expiracion (
        fecha_expiracion
    ),

    KEY idx_transferencia_agencia_usuario (
        agencia_id,
        usuario_id
    ),

    CONSTRAINT fk_transferencia_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_transferencia_agencia
        FOREIGN KEY (agencia_id)
        REFERENCES agencias(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE

)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;
