const express = require("express");

const {
    pool
} = require(
    "../config/database"
);

const {
    revocarSesion
} = require(
    "../utils/revocarSesion"
);

const {
    mostrarLogin,
    procesarLogin,
    cerrarSesion
} = require(
    "../controllers/authController"
);

const {
    validarOrigenMismaAplicacion
} = require(
    "../middleware/validarOrigenMiddleware"
);

const {
    mostrarTransferenciaLogin,
    procesarTransferenciaLogin
} = require(
    "../controllers/transferenciaLoginController"
);

const {

    obtenerUrlComercial

} = require(
    "../utils/urlComercial"
);

const router = express.Router();

/* =========================================================
   AVYNEXO - TRANSFERENCIA SEGURA ENTRE SUBDOMINIOS
========================================================= */

router.get(
    "/transferencia-login",
    mostrarTransferenciaLogin
);

router.post(
    "/transferencia-login",
    validarOrigenMismaAplicacion,
    procesarTransferenciaLogin
);

/* =========================================================
   LOGIN PRINCIPAL
========================================================= */

router.get(
    "/login",
    mostrarLogin
);

/* =========================================================
   AVYNEXO - PÁGINA PÚBLICA DE PLANES
========================================================= */


/* =========================================================
   AVYNEXO - COMPATIBILIDAD DE PLANES COMERCIALES
========================================================= */

router.get(

    "/planes",

    (req, res) => {

        const url =
            new URL(
                obtenerUrlComercial(req)
            );


        url.hash =
            "planes";


        const estadoHttp =

            process.env.NODE_ENV === "production"

                ? 301

                : 302;


        return res.redirect(

            estadoHttp,

            url.toString()

        );

    }

);


router.post(
    "/login",
    validarOrigenMismaAplicacion,
    procesarLogin
);

/* =========================================================
   AVYNEXO - ACCESO DESDE LA PÁGINA COMERCIAL
========================================================= */

router.post(

    "/",

    (req, res, next) => {

        const tipo =
            req.contextoDominio?.tipo;


        if (
            tipo !== "plataforma" &&
            tipo !== "local"
        ) {

            return next("route");

        }


        return next();

    },

    validarOrigenMismaAplicacion,

    procesarLogin

);

/* =========================================================
   AVYNEXO - CONTINUAR SESIÓN ACTIVA
========================================================= */

router.post(
    "/sesion/continuar",
    validarOrigenMismaAplicacion,
    async (req, res, next) => {

        res.setHeader(
            "Cache-Control",
            "no-store"
        );

        const usuario = req.session?.usuario;
        const contexto = req.contextoDominio;

        const esSuperadmin =
            contexto?.tipo === "plataforma" &&
            usuario?.rolCodigo === "superadmin";

        const esAgencia =
            contexto?.tipo === "agencia" &&
            usuario?.rolCodigo !== "superadmin" &&
            Number(usuario?.agenciaId) > 0 &&
            Number(usuario?.agenciaId) ===
                Number(contexto.agencia?.id);

        const esLocal =
            contexto?.tipo === "local" &&
            process.env.NODE_ENV !== "production";

        if (
            !usuario ||
            !(esSuperadmin || esAgencia || esLocal)
        ) {
            return res.status(401).json({
                ok: false
            });
        }

        /* =================================================
   VALIDAR AUTORIZACION ANTES DE RENOVAR LA SESION
================================================= */

try {

    const usuarios =
        await pool.query(
            `
            SELECT
                u.id,
                u.agencia_id,
                u.estado,
                u.version_autenticacion,

                r.codigo AS rol_codigo,
                r.activo AS rol_activo

            FROM usuarios u

            INNER JOIN roles r
                ON r.id = u.rol_id

            WHERE u.id = ?

            LIMIT 1
            `,
            [usuario.id]
        );


    const usuarioActual =
        usuarios[0];


    const versionSesion =
        Number(
            usuario.versionAutenticacion
        );

    const versionActual =
        Number(
            usuarioActual?.version_autenticacion
        );


    if (
        !usuarioActual ||
        usuarioActual.estado !== "activo" ||
        Number(usuarioActual.rol_activo) !== 1 ||
        usuarioActual.rol_codigo !== usuario.rolCodigo ||
        Number(usuarioActual.agencia_id) !==
            Number(usuario.agenciaId) ||
        !Number.isSafeInteger(versionSesion) ||
        versionSesion <= 0 ||
        !Number.isSafeInteger(versionActual) ||
        versionActual <= 0 ||
        versionSesion !== versionActual
    ) {

        return revocarSesion(
            req,
            res,
            "Tu sesión ya no se encuentra autorizada."
        );

    }

} catch (error) {

    console.error(
        "Error validando renovación de sesión:",
        error.code || error.name
    );

    return res.status(500).json({
        ok: false
    });

}

        /*
         * Guardar la sesión renueva su expiración
         * en MariaDB. No crea una sesión nueva.
         */

        req.session.save((error) => {

            if (error) {
                return next(error);
            }

            return res.json({
                ok: true
            });

        });

    }
);

router.post(
    "/logout",
    validarOrigenMismaAplicacion,
    cerrarSesion
);

module.exports = router;