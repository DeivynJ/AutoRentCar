
/* =========================================================
   AVYNEXO - CONTEXTO SEGURO DEL DOMINIO
========================================================= */

const {
    resolverAgenciaPorDominio
} = require(
    "../services/agenciaDominioService"
);

const ESTADOS_PERMITIDOS =
    new Set([
        "prueba",
        "activa"
    ]);

/* =========================================================
   CREAR MIDDLEWARE
========================================================= */

function crearCargadorContextoDominio(
    resolver = resolverAgenciaPorDominio
) {

    return async function cargarContextoDominio(
        req,
        res,
        next
    ) {

        try {

            const resultado =
                await resolver(
                    req.hostname
                );

            /* DOMINIO PRINCIPAL O LOCAL */

            if (
                resultado.tipo === "plataforma" ||
                resultado.tipo === "local"
            ) {

                req.contextoDominio =
                    resultado;

                return next();

            }

            /* DOMINIO NO REGISTRADO */

            if (
                resultado.tipo !== "agencia" ||
                !resultado.agencia
            ) {

                return res
                    .status(404)
                    .send(
                        "Dominio de agencia no encontrado."
                    );

            }

            const agencia =
                resultado.agencia;

            /* VALIDAR IDENTIFICADOR */

            if (
                !Number.isSafeInteger(
                    agencia.id
                ) ||
                agencia.id <= 0
            ) {

                return res
                    .status(403)
                    .send(
                        "Agencia no disponible."
                    );

            }

            /* VALIDAR ESTADO */

            if (
                !ESTADOS_PERMITIDOS.has(
                    agencia.estado
                )
            ) {

                return res
                    .status(403)
                    .send(
                        "Esta agencia no se encuentra disponible."
                    );

            }

            /*
             * Contexto público del dominio.
             *
             * NO reemplaza req.agencia.
             * NO concede acceso administrativo.
             */

            req.contextoDominio = {
                tipo: "agencia",
                slug: agencia.slug,

                agencia: {
                    id: agencia.id,
                    nombre: agencia.nombre,
                    slug: agencia.slug,
                    estado: agencia.estado
                }
            };

            return next();

        } catch (error) {

            console.error(
                "Error resolviendo el dominio de AVYNEXO:",
                error
            );

            return res
                .status(503)
                .send(
                    "No fue posible validar el dominio."
                );

        }

    };

}

/* =========================================================
   EXPORTACIONES
========================================================= */

module.exports = {
    cargarContextoDominio:
        crearCargadorContextoDominio(),

    crearCargadorContextoDominio
};
