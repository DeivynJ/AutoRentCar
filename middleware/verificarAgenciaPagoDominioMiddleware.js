
/* =========================================================
   AVYNEXO - AISLAMIENTO DE PAGOS POR SUBDOMINIO

   La agencia del pago procede del token
   validado previamente por el servidor.
========================================================= */

function verificarAgenciaPagoDelDominio(
    req,
    res,
    next
) {

    const contexto = req.contextoDominio;
    const acceso = req.accesoPagoPublico;

    /* Dominio sin validar */

    if (!contexto) {

        return res.status(503).send(
            "No fue posible validar el dominio."
        );

    }

    /* Token sin contexto de agencia validado */

    if (!acceso?.agencia) {

        return res.status(404).send(
            "El enlace de pago no es válido."
        );

    }

    /*
     * Compatibilidad temporal con enlaces
     * antiguos del dominio principal y localhost.
     */

    if (
        contexto.tipo === "plataforma" ||
        contexto.tipo === "local"
    ) {

        return next();

    }

    /* Solo aceptamos subdominios de agencia */

    if (
        contexto.tipo !== "agencia" ||
        !contexto.agencia
    ) {

        return res.status(404).send(
            "El enlace de pago no es válido."
        );

    }

    /*
     * Comparar agencia del dominio con agencia
     * asociada al token en MariaDB.
     */

    const idDominio =
        Number(contexto.agencia.id);

    const idPago =
        Number(acceso.agencia.id);

    const slugDominio =
        String(contexto.agencia.slug || "")
            .trim()
            .toLowerCase();

    const slugPago =
        String(acceso.agencia.slug || "")
            .trim()
            .toLowerCase();

    const identificadoresValidos =
        Number.isSafeInteger(idDominio) &&
        idDominio > 0 &&
        Number.isSafeInteger(idPago) &&
        idPago > 0;

    if (
        !identificadoresValidos ||
        idDominio !== idPago ||
        !slugDominio ||
        !slugPago ||
        slugDominio !== slugPago
    ) {

        return res.status(404).send(
            "El enlace de pago no es válido."
        );

    }

    return next();

}

module.exports = {
    verificarAgenciaPagoDelDominio
};
