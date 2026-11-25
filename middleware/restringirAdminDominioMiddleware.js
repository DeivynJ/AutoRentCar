
/* =========================================================
   AVYNEXO - RESTRINGIR PANEL GLOBAL POR DOMINIO
========================================================= */

function restringirAdminAlDominioPrincipal(
    req,
    res,
    next
) {

    const contexto =
        req.contextoDominio;

    /* CONTEXTO AUSENTE */

    if (!contexto) {

        return res
            .status(503)
            .send(
                "No fue posible validar el dominio."
            );

    }

    /* DOMINIO PRINCIPAL */

    if (
        contexto.tipo === "plataforma"
    ) {

        return next();

    }

    /*
     * Permitir localhost únicamente
     * fuera del entorno de producción.
     */

    if (
        contexto.tipo === "local" &&
        process.env.NODE_ENV !== "production"
    ) {

        return next();

    }

    /* BLOQUEAR ADMIN EN SUBDOMINIOS DE AGENCIA */

    return res
        .status(403)
        .send(
            "El panel global de AVYNEXO solo está disponible en el dominio principal."
        );

}

/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports = {
    restringirAdminAlDominioPrincipal
};
