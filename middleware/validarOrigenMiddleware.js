
/* =========================================================
   AVYNEXO - VALIDACIÓN DE ORIGEN POR DOMINIO
========================================================= */

const METODOS_SEGUROS =
    new Set([
        "GET",
        "HEAD",
        "OPTIONS"
    ]);

/* =========================================================
   NORMALIZAR ORIGEN HTTP / HTTPS
========================================================= */

function normalizarOrigen(
    valor
) {

    if (
        !valor ||
        typeof valor !== "string"
    ) {

        return null;

    }

    try {

        const url =
            new URL(
                valor.trim()
            );

        if (
            (
                url.protocol !== "https:" &&
                url.protocol !== "http:"
            ) ||
            url.username ||
            url.password
        ) {

            return null;

        }

        return url.origin;

    } catch {

        return null;

    }

}

/* =========================================================
   OBTENER ORIGEN DE LA SOLICITUD ACTUAL
========================================================= */

function obtenerOrigenSolicitudActual(
    req
) {

    const protocolo =
        String(
            req.protocol || ""
        ).toLowerCase();

    const host =
        req.get(
            "host"
        );

    if (
        !["http", "https"].includes(
            protocolo
        ) ||
        typeof host !== "string" ||
        !host.trim() ||
        /[\s\/@?#\\]/.test(host)
    ) {

        return null;

    }

    try {

        const url =
            new URL(
                `${protocolo}://${host}`
            );

        const hostname =
            String(
                req.hostname || ""
            )
                .toLowerCase()
                .replace(/\.$/, "");

        const hostnameHost =
            url.hostname
                .toLowerCase()
                .replace(/\.$/, "");

        if (
            hostname !== hostnameHost
        ) {

            return null;

        }

        return url.origin;

    } catch {

        return null;

    }

}

/* =========================================================
   VALIDAR ORIGEN DE LA SOLICITUD
========================================================= */

function validarOrigenMismaAplicacion(
    req,
    res,
    next
) {

    /* MÉTODOS SEGUROS */

    if (
        METODOS_SEGUROS.has(
            req.method
        )
    ) {

        return next();

    }

    /* ================================================
       VALIDAR CONTEXTO DEL DOMINIO
    ================================================= */

    const contexto =
        req.contextoDominio;

    if (
        !contexto ||
        ![
            "local",
            "plataforma",
            "agencia"
        ].includes(
            contexto.tipo
        ) ||
        (
            contexto.tipo === "agencia" &&
            !contexto.agencia
        )
    ) {

        return res
            .status(403)
            .send(
                "La solicitud fue rechazada por seguridad."
            );

    }

    /* ================================================
       COMPROBAR ORIGEN EXACTO
    ================================================= */

    const origenDestino =
        obtenerOrigenSolicitudActual(
            req
        );

    const origenRecibido =
        req.get(
            "origin"
        );

    /*
     * Utilizar Referer solamente cuando
     * Origin no está presente.
     *
     * Un Origin inválido nunca debe
     * sustituirse por Referer.
     */

    const origenFuente =
        origenRecibido !== undefined &&
        origenRecibido !== null

            ? normalizarOrigen(
                origenRecibido
            )

            : normalizarOrigen(
                req.get("referer")
            );

    /* ================================================
       RECHAZAR ORÍGENES DIFERENTES
    ================================================= */

    if (
        !origenDestino ||
        !origenFuente ||
        origenDestino !== origenFuente
    ) {

        return res
            .status(403)
            .send(
                "La solicitud fue rechazada por seguridad."
            );

    }

    return next();

}

/* =========================================================
   EXPORTACIONES
========================================================= */

module.exports = {

    validarOrigenMismaAplicacion

};
