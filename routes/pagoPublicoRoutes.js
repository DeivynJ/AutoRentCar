const express =
    require(
        "express"
    );


const {
    mostrarPagoPublico,
    registrarComprobantePagoPublico
} = require(
    "../controllers/pagoPublicoController"
);

const {
    requerirTokenPagoValido
} = require(
    "../middleware/pagoPublicoMiddleware"
);

const {
    verificarAgenciaPagoDelDominio
} = require(
    "../middleware/verificarAgenciaPagoDominioMiddleware"
);


const {
    subirComprobantePago
} = require(
    "../middleware/uploadComprobantePagoMiddleware"
);


const router =
    express.Router();


/* =========================================================
   PÁGINA PÚBLICA DE PAGO
========================================================= */

/*
 * El token funciona como credencial temporal.
 *
 * No se utiliza:
 * - reservacionId;
 * - agenciaId;
 * - código de reservación;
 *
 * para autorizar el acceso.
 */

router.get(
    "/pago/:token",

    requerirTokenPagoValido,

    verificarAgenciaPagoDelDominio,

    mostrarPagoPublico
);

/* =========================================================
   ENVIAR COMPROBANTE DE PAGO
========================================================= */

router.post(
    "/pago/:token/comprobante",

    requerirTokenPagoValido,

    verificarAgenciaPagoDelDominio,

    subirComprobantePago,

    registrarComprobantePagoPublico
);

/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports =
    router;