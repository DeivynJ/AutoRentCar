const express = require("express");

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

router.get(
    "/planes",
    (req, res) => {

        return res.render(
            "auth/planes",
            {
                titulo: "Planes"
            }
        );

    }
);

router.post(
    "/login",
    validarOrigenMismaAplicacion,
    procesarLogin
);

/* =========================================================
   AVYNEXO - CONTINUAR SESIÓN ACTIVA
========================================================= */

router.post(
    "/sesion/continuar",
    validarOrigenMismaAplicacion,
    (req, res, next) => {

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