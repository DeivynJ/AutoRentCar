
/* =========================================================
   AVYNEXO - AISLAMIENTO DE API PÚBLICA POR DOMINIO
========================================================= */

function verificarAgenciaPublicaDelDominio(
    req,
    res,
    next
) {

    const contexto =
        req.contextoDominio;

    /* CONTEXTO NO VALIDADO */

    if (!contexto) {

        return res.status(503).json({
            ok: false,
            mensaje:
                "No fue posible validar el dominio."
        });

    }

    /*
     * Compatibilidad temporal:
     * dominio principal y localhost.
     */

    if (
        contexto.tipo === "plataforma" ||
        contexto.tipo === "local"
    ) {

        return next();

    }

    /* SUBDOMINIO SIN AGENCIA VÁLIDA */

    if (
        contexto.tipo !== "agencia" ||
        !contexto.agencia
    ) {

        return res.status(404).json({
            ok: false,
            mensaje:
                "Agencia no encontrada."
        });

    }

    /*
     * El slug de la API debe coincidir
     * con la agencia identificada
     * previamente desde MariaDB.
     */

    const slugSolicitado =
        String(
            req.params?.slug || ""
        )
            .trim()
            .toLowerCase();

    const slugDominio =
        String(
            contexto.agencia.slug || ""
        )
            .trim()
            .toLowerCase();

    if (
        !slugSolicitado ||
        !slugDominio ||
        slugSolicitado !== slugDominio
    ) {

        return res.status(404).json({
            ok: false,
            mensaje:
                "Agencia no encontrada."
        });

    }

    /* AGENCIA DEL DOMINIO CORRECTA */

    return next();

}

/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports = {
    verificarAgenciaPublicaDelDominio
};
