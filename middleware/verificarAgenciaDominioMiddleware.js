
/* =========================================================
   AVYNEXO - VERIFICAR AGENCIA DEL SUBDOMINIO
========================================================= */

function verificarAgenciaDelSubdominio(
    req,
    res,
    next
) {

    const contexto =
        req.contextoDominio;

    /* CONTEXTO NO VALIDADO */

    if (!contexto) {

        return res
            .status(503)
            .send(
                "No fue posible validar el dominio."
            );

    }

/*
 * El dominio principal de AVYNEXO
 * no puede mostrar paneles de agencias.
 */

if (contexto.tipo === "plataforma") {

    return res
        .status(403)
        .send(
            "El panel de agencia debe abrirse desde su subdominio."
        );

}

/*
 * Conservar compatibilidad con localhost
 * exclusivamente durante el desarrollo.
 */

if (
    contexto.tipo === "local" &&
    process.env.NODE_ENV !== "production"
) {

    return next();

}

    /* SUBDOMINIO NO VÁLIDO */

    if (
        contexto.tipo !== "agencia" ||
        !contexto.agencia
    ) {

        return res
            .status(404)
            .send(
                "Dominio de agencia no encontrado."
            );

    }

    /*
     * req.agencia proviene del contexto
     * autenticado y validado en MariaDB.
     *
     * Nunca utilizamos agencia_id
     * proporcionado en body/query/params.
     */

    const agenciaAutenticadaId =
        Number(
            req.agencia?.id
        );

    const agenciaDominioId =
        Number(
            contexto.agencia.id
        );

    if (
        !Number.isSafeInteger(
            agenciaAutenticadaId
        ) ||
        agenciaAutenticadaId <= 0 ||
        !Number.isSafeInteger(
            agenciaDominioId
        ) ||
        agenciaDominioId <= 0
    ) {

        return res
            .status(403)
            .send(
                "No fue posible validar el acceso a la agencia."
            );

    }

    /* EVITAR ACCESO CRUZADO ENTRE AGENCIAS */

    if (
        agenciaAutenticadaId !==
        agenciaDominioId
    ) {

        return res
            .status(403)
            .send(
                "Este panel no corresponde al dominio de la agencia."
            );

    }

    /* AGENCIA Y SUBDOMINIO COINCIDEN */

    return next();

}

/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports = {
    verificarAgenciaDelSubdominio
};
