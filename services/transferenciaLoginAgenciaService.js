
"use strict";

const crypto = require("node:crypto");

const DURACION_SEGUNDOS = 60;
const FORMATO_TOKEN = /^[a-f0-9]{64}$/;

function validarId(valor) {
    const id = Number(valor);

    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error(
            "Identificador de transferencia inválido."
        );
    }

    return id;
}

function calcularHashToken(token) {
    if (
        typeof token !== "string" ||
        !FORMATO_TOKEN.test(token)
    ) {
        return null;
    }

    return crypto
        .createHash("sha256")
        .update(token, "utf8")
        .digest("hex");
}

function crearServicioTransferenciaLoginAgencia({
    obtenerConexion
} = {}) {

    const conectar = obtenerConexion || (() =>
        require("../config/database")
            .pool.getConnection()
    );

    async function emitirTransferencia({
    usuarioId,
    agenciaId,
    versionAutenticacion
}) {

    const usuario = validarId(usuarioId);
    const agencia = validarId(agenciaId);
    const version = validarId(versionAutenticacion);

        const token = crypto
            .randomBytes(32)
            .toString("hex");

        const hash = calcularHashToken(token);

        let conexion;
        let transaccion = false;

        try {
            conexion = await conectar();

            await conexion.beginTransaction();
            transaccion = true;

            const filas = await conexion.query(`
                SELECT a.slug
                FROM usuarios u
                INNER JOIN roles r
                    ON r.id = u.rol_id
                INNER JOIN agencias a
                    ON a.id = u.agencia_id
                WHERE u.id = ?
                AND u.agencia_id = ?
                AND u.version_autenticacion = ?
                AND u.estado = 'activo'
                AND (
                      u.bloqueado_hasta IS NULL
                      OR u.bloqueado_hasta <= NOW()
                  )
                  AND r.activo = 1
                  AND r.codigo <> 'superadmin'
                  AND a.estado IN ('prueba', 'activa')
                LIMIT 1
                FOR UPDATE
            `, [usuario, agencia, version]);

            if (!filas.length) {
                throw new Error(
                    "No se puede emitir una transferencia para este usuario."
                );
            }

            const slug = String(
                filas[0].slug || ""
            ).trim().toLowerCase();

            const {
                obtenerContextoDominio
            } = require("../utils/contextoDominio");

            if (
                obtenerContextoDominio(
                    `${slug}.avynexo.com`
                ).tipo !== "agencia"
            ) {
                throw new Error(
                    "El subdominio de la agencia no es válido."
                );
            }

            const resultado = await conexion.query(`
                INSERT INTO transferencias_login_agencia (
                    usuario_id,
                    agencia_id,
                    token_hash,
                    fecha_expiracion
                )
                VALUES (
                    ?, ?, ?,
                    DATE_ADD(
                        NOW(3),
                        INTERVAL 60 SECOND
                    )
                )
            `, [usuario, agencia, hash]);

            if (
                Number(resultado.affectedRows) !== 1
            ) {
                throw new Error(
                    "No se pudo registrar la transferencia."
                );
            }

            await conexion.commit();
            transaccion = false;

            return {
                token,
                slug,
                duracionSegundos:
                    DURACION_SEGUNDOS
            };

        } catch (error) {
            if (transaccion && conexion) {
                try {
                    await conexion.rollback();
                } catch (_) {}
            }

            throw error;

        } finally {
            conexion?.release();
        }
    }

    async function consumirTransferencia({
        token,
        contextoDominio
    }) {

        const hash = calcularHashToken(token);

        if (
            !hash ||
            contextoDominio?.tipo !== "agencia"
        ) {
            return null;
        }

        const agenciaDominio =
            contextoDominio.agencia;

        const idDominio = Number(
            agenciaDominio?.id
        );

        const slugDominio = String(
            agenciaDominio?.slug || ""
        ).trim().toLowerCase();

        if (
            !Number.isSafeInteger(idDominio) ||
            idDominio <= 0 ||
            !slugDominio
        ) {
            return null;
        }

        let conexion;
        let transaccion = false;

        try {
            conexion = await conectar();

            await conexion.beginTransaction();
            transaccion = true;

            const filas = await conexion.query(`
                SELECT
                    t.id AS transferencia_id,
                    u.id,
                    u.agencia_id,
                    u.nombre,
                    u.apellido,
                    u.correo,
                    u.foto_perfil,
                    u.version_autenticacion,
                    r.id AS rol_id,
                    r.nombre AS rol_nombre,
                    r.codigo AS rol_codigo,
                    r.nivel AS rol_nivel,
                    a.slug AS agencia_slug
                FROM transferencias_login_agencia t
                INNER JOIN usuarios u
                    ON u.id = t.usuario_id
                   AND u.agencia_id = t.agencia_id
                INNER JOIN roles r
                    ON r.id = u.rol_id
                INNER JOIN agencias a
                    ON a.id = t.agencia_id
                WHERE t.token_hash = ?
                  AND t.fecha_consumo IS NULL
                  AND t.fecha_expiracion > NOW(3)
                  AND u.estado = 'activo'
                  AND (
                      u.bloqueado_hasta IS NULL
                      OR u.bloqueado_hasta <= NOW()
                  )
                  AND r.activo = 1
                  AND r.codigo <> 'superadmin'
                  AND a.estado IN ('prueba', 'activa')
                LIMIT 1
                FOR UPDATE
            `, [hash]);

            const fila = filas[0];

            if (
                !fila ||
                Number(fila.agencia_id) !== idDominio ||
                String(fila.agencia_slug)
                    .toLowerCase() !== slugDominio
            ) {
                await conexion.rollback();
                transaccion = false;
                return null;
            }

            const resultado = await conexion.query(`
                UPDATE transferencias_login_agencia
                SET fecha_consumo = NOW(3)
                WHERE id = ?
                  AND fecha_consumo IS NULL
                  AND fecha_expiracion > NOW(3)
            `, [fila.transferencia_id]);

            if (
                Number(resultado.affectedRows) !== 1
            ) {
                await conexion.rollback();
                transaccion = false;
                return null;
            }

            await conexion.commit();
            transaccion = false;

            return {
    id: Number(fila.id),

    versionAutenticacion:
        Number(fila.version_autenticacion),

    agenciaId:
        Number(fila.agencia_id),
                nombre: fila.nombre,
                apellido: fila.apellido,
                correo: fila.correo,
                foto_perfil:
                    fila.foto_perfil || null,
                rolId: Number(fila.rol_id),
                rolNombre: fila.rol_nombre,
                rolCodigo: fila.rol_codigo,
                rolNivel: Number(fila.rol_nivel)
            };

        } catch (error) {
            if (transaccion && conexion) {
                try {
                    await conexion.rollback();
                } catch (_) {}
            }

            throw error;

        } finally {
            conexion?.release();
        }
    }

    return {
        emitirTransferencia,
        consumirTransferencia
    };
}

module.exports = {
    crearServicioTransferenciaLoginAgencia,
    ...crearServicioTransferenciaLoginAgencia()
};
