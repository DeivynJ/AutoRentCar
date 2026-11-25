
/* =========================================================
   AVYNEXO - ENLACES DE PAGO POR SUBDOMINIO
========================================================= */

function construirEnlacePagoAgencia(
    slugEntrada,
    tokenEntrada,
    baseUrlEntrada
) {

    const slug = String(
        slugEntrada || ""
    ).trim().toLowerCase();

    const token = String(
        tokenEntrada || ""
    ).trim();

    const slugValido =
        /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
            .test(slug);

    const reservados = new Set([
        "www",
        "admin",
        "api",
        "mail",
        "smtp",
        "static",
        "autodiscover"
    ]);

    if (!slugValido || reservados.has(slug)) {
        throw new Error(
            "Slug de agencia inválido para enlace de pago."
        );
    }

    if (!/^[a-f0-9]{64}$/i.test(token)) {
        throw new Error(
            "Token de pago inválido."
        );
    }

    let url;

    try {
        url = new URL(String(baseUrlEntrada || ""));
    } catch {
        throw new Error(
            "URL pública de AVYNEXO inválida."
        );
    }

    if (
        !["http:", "https:"].includes(url.protocol) ||
        url.username ||
        url.password
    ) {
        throw new Error(
            "Configuración de URL pública no permitida."
        );
    }

    const hostBase = url.hostname
        .toLowerCase()
        .replace(/\.$/, "");

    
/* =========================================================
   AVYNEXO - SEGURIDAD DE URL EN PRODUCCIÓN

   Nunca generar enlaces locales o HTTP
   cuando NODE_ENV sea production.
========================================================= */

if (process.env.NODE_ENV === "production") {

    const dominiosPermitidos = new Set([
        "avynexo.com",
        "www.avynexo.com"
    ]);

    if (
        url.protocol !== "https:" ||
        !dominiosPermitidos.has(hostBase)
    ) {

        throw new Error(
            "En producción, la URL pública debe ser HTTPS y utilizar el dominio principal de AVYNEXO."
        );

    }

}


    if (
        hostBase === "avynexo.com" ||
        hostBase === "www.avynexo.com"
    ) {

        url.hostname = `${slug}.avynexo.com`;

    } else if (
        hostBase === "localhost" ||
        hostBase === "127.0.0.1"
    ) {

        url.hostname = `${slug}.localhost`;

    } else {

        throw new Error(
            "Dominio base no autorizado para AVYNEXO."
        );

    }

    url.pathname = `/pago/${token}`;
    url.search = "";
    url.hash = "";

    return url.toString();

}

module.exports = {
    construirEnlacePagoAgencia
};
