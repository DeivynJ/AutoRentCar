const session = require("express-session");

/* =========================================================
   STORE DE SESIONES EN MARIADB
========================================================= */

class MariaDbSessionStore extends session.Store {

    constructor({
        pool,
        ttlMs = 1000 * 60 * 60 * 8,
        cleanupIntervalMs = 1000 * 60 * 15
    } = {}) {

        super();

        if (!pool) {
            throw new Error(
                "MariaDbSessionStore requiere un pool de MariaDB."
            );
        }

        this.pool = pool;
        this.ttlMs = ttlMs;

        /*
         * Limpieza periódica de sesiones expiradas.
         * unref() evita que este temporizador por sí solo
         * mantenga vivo el proceso Node.
         */
        this.cleanupTimer = setInterval(
            () => {
                this.limpiarExpiradas().catch(
                    (error) => {
                        console.error(
                            "❌ Error limpiando sesiones expiradas:",
                            error.message
                        );
                    }
                );
            },
            cleanupIntervalMs
        );

        if (
            typeof this.cleanupTimer.unref ===
            "function"
        ) {
            this.cleanupTimer.unref();
        }
    }


    /* =====================================================
       CALCULAR EXPIRACIÓN
    ===================================================== */

    obtenerExpiracion(sesion) {

        const expiracionCookie =
            sesion?.cookie?.expires;

        if (expiracionCookie) {

            const fecha =
                new Date(expiracionCookie);

            if (!Number.isNaN(fecha.getTime())) {
                return fecha;
            }
        }

        const maxAge =
            Number(
                sesion?.cookie?.originalMaxAge ??
                sesion?.cookie?.maxAge
            );

        if (
            Number.isFinite(maxAge) &&
            maxAge > 0
        ) {
            return new Date(
                Date.now() + maxAge
            );
        }

        return new Date(
            Date.now() + this.ttlMs
        );
    }


    /* =====================================================
       OBTENER SESIÓN
    ===================================================== */

    async get(sid, callback) {

        try {

            const filas =
                await this.pool.query(
                    `
                    SELECT
                        datos
                    FROM sesiones
                    WHERE session_id = ?
                    AND expira_en > NOW(3)
                    LIMIT 1
                    `,
                    [sid]
                );

            if (!filas.length) {
                callback(null, null);
                return;
            }

            try {

                const sesion =
                    JSON.parse(
                        filas[0].datos
                    );

                callback(
                    null,
                    sesion
                );

            } catch (error) {

                /*
                 * Si una sesión estuviera dañada,
                 * la eliminamos y la tratamos como
                 * una sesión inexistente.
                 */
                await this.pool.query(
                    `
                    DELETE FROM sesiones
                    WHERE session_id = ?
                    `,
                    [sid]
                );

                callback(
                    null,
                    null
                );
            }

        } catch (error) {

            callback(error);
        }
    }


    /* =====================================================
       GUARDAR / ACTUALIZAR SESIÓN
    ===================================================== */

    async set(sid, sesion, callback) {

        try {

            const datos =
                JSON.stringify(sesion);

            const expiraEn =
                this.obtenerExpiracion(
                    sesion
                );

            await this.pool.query(
                `
                INSERT INTO sesiones (
                    session_id,
                    datos,
                    expira_en
                )
                VALUES (
                    ?,
                    ?,
                    ?
                )
                ON DUPLICATE KEY UPDATE
                    datos = VALUES(datos),
                    expira_en = VALUES(expira_en)
                `,
                [
                    sid,
                    datos,
                    expiraEn
                ]
            );

            callback?.(null);

        } catch (error) {

            callback?.(error);
        }
    }


    /* =====================================================
       ELIMINAR SESIÓN
    ===================================================== */

    async destroy(sid, callback) {

        try {

            await this.pool.query(
                `
                DELETE FROM sesiones
                WHERE session_id = ?
                `,
                [sid]
            );

            callback?.(null);

        } catch (error) {

            callback?.(error);
        }
    }


    /* =====================================================
       RENOVAR EXPIRACIÓN
    ===================================================== */

    async touch(sid, sesion, callback) {

        try {

            const expiraEn =
                this.obtenerExpiracion(
                    sesion
                );

            await this.pool.query(
                `
                UPDATE sesiones
                SET expira_en = ?
                WHERE session_id = ?
                `,
                [
                    expiraEn,
                    sid
                ]
            );

            callback?.(null);

        } catch (error) {

            callback?.(error);
        }
    }


    /* =====================================================
       LIMPIAR EXPIRADAS
    ===================================================== */

    async limpiarExpiradas() {

        await this.pool.query(
            `
            DELETE FROM sesiones
            WHERE expira_en <= NOW(3)
            `
        );
    }
}


module.exports =
    MariaDbSessionStore;
