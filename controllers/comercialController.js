
/* =========================================================
   AVYNEXO - CONTROLADOR COMERCIAL
========================================================= */

"use strict";

const {

    planesComerciales,

    crearEnlaceWhatsApp

} = require(
    "../config/comercial"
);


const AVISOS_LOGIN = new Map([

    [
        "suscripcion_vencida",
        "La suscripción de tu agencia ha vencido. Comunícate con el administrador de la plataforma para renovar el servicio."
    ],

    [
        "login_invalido",
        "No fue posible iniciar sesión con las credenciales proporcionadas."
    ],

    [
        "campos_incompletos",
        "Completa el correo y la contraseña."
    ],

    [
        "error_acceso",
        "Ocurrió un error al iniciar sesión."
    ]

]);


/* =========================================================
   RENDERIZAR PÁGINA COMERCIAL
========================================================= */

function renderizarInicioComercial(
    req,
    res,
    {
        abrirLogin = false,
        errorLogin = null,
        estadoHttp = 200
    } = {}
) {

    const tipo =
        req.contextoDominio?.tipo;


    const hostname =
        String(req.hostname || "")
            .toLowerCase()
            .replace(/\.$/, "");


    const esDominioOficial =

        process.env.NODE_ENV === "production" &&

        tipo === "plataforma" &&

        (
            hostname === "avynexo.com" ||
            hostname === "www.avynexo.com"
        );


    const esVistaDeAcceso =

        abrirLogin ||
        Boolean(errorLogin) ||
        req.method === "POST";


    /* CONFIGURACIÓN SEO */

    if (
        esDominioOficial &&
        !esVistaDeAcceso
    ) {

        res.setHeader(
            "Link",
            '<https://avynexo.com/>; rel="canonical"'
        );

    } else {

        res.setHeader(
            "X-Robots-Tag",
            "noindex"
        );

    }


    /* NO ALMACENAR RESPUESTAS DE AUTENTICACIÓN */

    if (esVistaDeAcceso) {

        res.setHeader(
            "Cache-Control",
            "no-store, private"
        );

    }


    return res.status(estadoHttp).render(

        "comercial/inicio",

        {

            titulo:
                "Software de gestión para agencias de alquiler de vehículos | AVYNEXO",

            descripcion:
                "Gestiona vehículos, reservaciones, clientes, sucursales y pagos desde una sola plataforma. Digitaliza y organiza tu agencia de alquiler con AVYNEXO.",

           anio:
    new Date().getFullYear(),

abrirLogin:
    Boolean(abrirLogin || errorLogin),

errorLogin,

planesComerciales,

crearEnlaceWhatsApp

        }

    );

}


/* =========================================================
   MOSTRAR INICIO COMERCIAL
========================================================= */

function mostrarInicioComercial(
    req,
    res,
    next
) {

    const tipo =
        req.contextoDominio?.tipo;


    if (
        tipo !== "plataforma" &&
        tipo !== "local"
    ) {

        return next();

    }


    const aviso =
        req.query.aviso;


    const errorLogin =

        typeof aviso === "string"

            ? AVISOS_LOGIN.get(aviso) || null

            : null;


    return renderizarInicioComercial(

        req,

        res,

        {

            abrirLogin:
                req.query.acceso === "1" ||
                Boolean(errorLogin),

            errorLogin

        }

    );

}


module.exports = {

    mostrarInicioComercial,

    renderizarInicioComercial

};
