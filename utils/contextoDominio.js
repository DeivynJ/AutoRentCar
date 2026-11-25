
/* =========================================================
   AVYNEXO - CONTEXTO DE DOMINIO Y SUBDOMINIO
========================================================= */

const DOMINIO_PRINCIPAL =
    "avynexo.com";

const SUBDOMINIOS_RESERVADOS =
    new Set([
        "www",
        "admin",
        "api",
        "mail",
        "smtp",
        "static",
        "autodiscover"
    ]);

const PATRON_SLUG =
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/* =========================================================
   IDENTIFICAR DOMINIO
========================================================= */

function obtenerContextoDominio(
    hostname
) {

    const host =
        String(hostname || "")
            .trim()
            .toLowerCase()
            .replace(/\.$/, "");

    /* ENTORNO LOCAL */

    if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "::1" ||
        host === "[::1]"
    ) {

        return {
            tipo: "local",
            slug: null
        };

    }

    /* PLATAFORMA PRINCIPAL */

    if (
        host === DOMINIO_PRINCIPAL ||
        host === `www.${DOMINIO_PRINCIPAL}`
    ) {

        return {
            tipo: "plataforma",
            slug: null
        };

    }

    /* SUBDOMINIOS DE AGENCIA */

    let sufijo = null;

    if (
        host.endsWith(
            `.${DOMINIO_PRINCIPAL}`
        )
    ) {

        sufijo =
            `.${DOMINIO_PRINCIPAL}`;

    } else if (
        host.endsWith(".localhost")
    ) {

        /* Permite pruebas locales posteriores */

        sufijo = ".localhost";

    }

    if (!sufijo) {

        return {
            tipo: "no_valido",
            slug: null
        };

    }

    const slug =
        host.slice(
            0,
            -sufijo.length
        );

    /* VALIDAR IDENTIFICADOR */

    if (
        !PATRON_SLUG.test(slug) ||
        SUBDOMINIOS_RESERVADOS.has(slug)
    ) {

        return {
            tipo: "no_valido",
            slug: null
        };

    }

    return {
        tipo: "agencia",
        slug
    };

}

/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports = {
    obtenerContextoDominio
};
