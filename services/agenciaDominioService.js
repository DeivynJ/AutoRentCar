
/* =========================================================
   AVYNEXO - IDENTIFICACIÓN DE AGENCIA POR DOMINIO
========================================================= */

const {
    pool
} = require(
    "../config/database"
);

const {
    obtenerContextoDominio
} = require(
    "../utils/contextoDominio"
);

/* =========================================================
   RESOLVER AGENCIA DESDE EL HOSTNAME
========================================================= */

async function resolverAgenciaPorDominio(
    hostname,
    consultar = (sql, parametros) =>
        pool.query(sql, parametros)
) {

    const contexto =
        obtenerContextoDominio(
            hostname
        );

    /*
     * El dominio principal y los dominios
     * inválidos no identifican una agencia.
     */

    if (
        contexto.tipo !== "agencia"
    ) {

        return {
            ...contexto,
            agencia: null
        };

    }

    /*
     * El slug debe existir realmente en MariaDB.
     *
     * No aceptamos agencia_id proporcionado
     * por el visitante.
     */

    const agencias =
        await consultar(
            `
            SELECT
                id,
                nombre,
                slug,
                estado

            FROM agencias

            WHERE slug = ?

            LIMIT 1
            `,
            [
                contexto.slug
            ]
        );

    if (
        !agencias.length
    ) {

        return {
            tipo: "agencia_no_encontrada",
            slug: contexto.slug,
            agencia: null
        };

    }

    const registro =
        agencias[0];

    return {
        tipo: "agencia",
        slug: contexto.slug,

        agencia: {
            id: Number(registro.id),
            nombre: registro.nombre,
            slug: registro.slug,
            estado: registro.estado
        }
    };

}

/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports = {
    resolverAgenciaPorDominio
};
