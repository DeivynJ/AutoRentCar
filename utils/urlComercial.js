
/* =========================================================
   AVYNEXO - URL CENTRAL DE ACCESO COMERCIAL
========================================================= */

"use strict";


function obtenerUrlComercial(
    req,
    {
        abrirLogin = false,
        aviso = null
    } = {}
) {

    const contexto =
        req.contextoDominio;


    const hostname =
        String(req.hostname || "")
            .toLowerCase()
            .replace(/\.$/, "");


    const esEntornoLocal =

        process.env.NODE_ENV !== "production" &&

        (

            contexto?.tipo === "local" ||

            (
                contexto?.tipo === "agencia" &&
                hostname.endsWith(".localhost")
            )

        );


    let origen =
        "https://avynexo.com";


    if (esEntornoLocal) {

        const puerto =
            Number(process.env.PORT) || 3000;


        if (
            !Number.isSafeInteger(puerto) ||
            puerto < 1 ||
            puerto > 65535
        ) {

            throw new Error(
                "Puerto local inválido."
            );

        }


        origen =
            `http://localhost:${puerto}`;

    }


    const url =
        new URL("/", origen);


    if (abrirLogin) {

        url.searchParams.set(
            "acceso",
            "1"
        );

    }


    const avisosPermitidos =
        new Set([

            "suscripcion_vencida",

            "login_invalido",

            "campos_incompletos",

            "error_acceso"

        ]);


    if (avisosPermitidos.has(aviso)) {

        url.searchParams.set(
            "aviso",
            aviso
        );

    }


    return url.toString();

}


module.exports = {

    obtenerUrlComercial

};
