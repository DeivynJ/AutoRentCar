/* =========================================================
   AVYNEXO
   025 - VERSION DE AUTENTICACION DE USUARIOS
========================================================= */

ALTER TABLE usuarios

ADD COLUMN IF NOT EXISTS version_autenticacion
    INT UNSIGNED NOT NULL DEFAULT 1

AFTER password_hash;