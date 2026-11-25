"use strict";

// AVYNEXO — Paso 103: integración controlada con MariaDB LOCAL.
// Colocar en AutoRentCar/scripts/ y ejecutar desde la raíz del proyecto.
// No modifica usuarios, agencias, roles ni sesiones. Crea temporalmente
// transferencias reales SOLO en BD local y las elimina al finalizar.

const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");
const raiz = path.resolve(__dirname, "..");
require(path.join(raiz, "node_modules", "dotenv")).config({
    path: path.join(raiz, ".env"), quiet: true
});

const host = String(process.env.DB_HOST || "").trim().toLowerCase();
const entorno = String(process.env.NODE_ENV || "development").trim().toLowerCase();
const hostsLocales = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

if (!hostsLocales.has(host) || entorno === "production") {
    console.error("BLOQUEADO: solo DB_HOST local y NODE_ENV distinto de production.");
    process.exit(2);
}
if (process.env.AVYNEXO_PASO103_AUTORIZADO !== "SI") {
    console.error("BLOQUEADO: falta autorización explícita AVYNEXO_PASO103_AUTORIZADO=SI.");
    process.exit(2);
}

const { pool } = require(path.join(raiz, "config", "database"));
const { crearServicioTransferenciaLoginAgencia } = require(
    path.join(raiz, "services", "transferenciaLoginAgenciaService")
);
const servicio = crearServicioTransferenciaLoginAgencia({
    obtenerConexion: () => pool.getConnection()
});
const hashes = [];
const hash = token => crypto.createHash("sha256").update(token).digest("hex");
const registrar = token => { hashes.push(hash(token)); return token; };
let conexionLimpieza;

async function iniciar() {
    let conexion;
    let fallo = null;
    try {
        conexion = await pool.getConnection();
        const db = await conexion.query("SELECT DATABASE() AS nombre, @@hostname AS servidor");
        console.log("Base local:", db[0].nombre, "| servidor:", db[0].servidor);
        if (!db[0].nombre) throw new Error("No hay base seleccionada.");
        const tablas = await conexion.query(`
            SELECT COUNT(*) AS cantidad
            FROM information_schema.tables
            WHERE table_schema = DATABASE()
              AND table_name = 'transferencias_login_agencia'
        `);
        if (Number(tablas[0].cantidad) !== 1) {
            throw new Error("Falta tabla transferencias_login_agencia. No se aplicó ninguna migración.");
        }
        const usuarios = await conexion.query(`
            SELECT u.id AS usuario_id, a.id AS agencia_id, a.slug
            FROM usuarios u
            INNER JOIN roles r ON r.id = u.rol_id
            INNER JOIN agencias a ON a.id = u.agencia_id
            WHERE u.estado = 'activo'
              AND (u.bloqueado_hasta IS NULL OR u.bloqueado_hasta <= NOW())
              AND r.activo = 1 AND r.codigo <> 'superadmin'
              AND a.estado IN ('prueba', 'activa')
            ORDER BY u.id ASC LIMIT 1
        `);
        if (!usuarios.length) {
            throw new Error("No existe usuario de agencia elegible en BD local. No se alteró ningún registro.");
        }
        const { usuario_id: usuarioId, agencia_id: agenciaId, slug } = usuarios[0];
        const contextoDominio = { tipo: "agencia", agencia: { id: agenciaId, slug } };
        console.log("Usuario de prueba seleccionado: ID", usuarioId, "| agencia ID", agenciaId);
        conexion.release(); conexion = null;

        // 1. Uso único en la BD real
        const t1 = await servicio.emitirTransferencia({ usuarioId, agenciaId });
        registrar(t1.token);
        assert.ok(await servicio.consumirTransferencia({ token: t1.token, contextoDominio }));
        assert.equal(await servicio.consumirTransferencia({ token: t1.token, contextoDominio }), null);
        console.log("OK 1/3: token consumido no puede reutilizarse.");

        // 2. Caducidad: acelerar vencimiento de UN token creado por la prueba
        const t2 = await servicio.emitirTransferencia({ usuarioId, agenciaId });
        const h2 = hash(registrar(t2.token));
        conexion = await pool.getConnection();
        const caducar = await conexion.query(`
            UPDATE transferencias_login_agencia
            SET fecha_expiracion = DATE_SUB(NOW(3), INTERVAL 1 SECOND)
            WHERE token_hash = ? AND fecha_consumo IS NULL
        `, [h2]);
        assert.equal(Number(caducar.affectedRows), 1);
        conexion.release(); conexion = null;
        assert.equal(await servicio.consumirTransferencia({ token: t2.token, contextoDominio }), null);
        console.log("OK 2/3: MariaDB rechaza token vencido.");

        // 3. Dos conexiones del pool compiten por el MISMO token
        const t3 = await servicio.emitirTransferencia({ usuarioId, agenciaId });
        registrar(t3.token);
        const resultados = await Promise.allSettled([
            servicio.consumirTransferencia({ token: t3.token, contextoDominio }),
            servicio.consumirTransferencia({ token: t3.token, contextoDominio })
        ]);
        for (const r of resultados) {
            if (r.status === "rejected") throw r.reason;
        }
        const exitos = resultados.filter(r => r.value && r.value.id === Number(usuarioId)).length;
        const rechazos = resultados.filter(r => r.value === null).length;
        assert.equal(exitos, 1);
        assert.equal(rechazos, 1);
        console.log("OK 3/3: consumo simultáneo => 1 éxito, 1 rechazo.");
        console.log("PASO 103: 3/3 comprobaciones superadas.");
    } catch (e) {
        fallo = e;
        console.error("FALLO PASO 103:", e.message);
        process.exitCode = 1;
    } finally {
        if (conexion) conexion.release();
        if (hashes.length) {
            try {
                conexionLimpieza = await pool.getConnection();
                // Exclusivamente hashes generados por esta ejecución.
                const marcadores = hashes.map(() => "?").join(",");
                const borrado = await conexionLimpieza.query(
                    `DELETE FROM transferencias_login_agencia WHERE token_hash IN (${marcadores})`, hashes
                );
                console.log("Limpieza:", Number(borrado.affectedRows), "transferencias de prueba eliminadas.");
                if (Number(borrado.affectedRows) !== hashes.length) {
                    console.error("AVISO: verificar registros de esta prueba antes de repetir.");
                    process.exitCode = 1;
                }
            } catch (e) {
                console.error("ALERTA: limpieza incompleta:", e.message);
                console.error("No ejecutar nuevamente hasta revisar transferencias_login_agencia.");
                process.exitCode = 1;
            } finally {
                conexionLimpieza?.release();
            }
        }
        await pool.end();
    }
}

iniciar().catch(e => { console.error(e.message); process.exitCode = 1; });
