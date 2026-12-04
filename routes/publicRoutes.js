const express =
    require(
        "express"
    );

const path =
    require(
        "path"
    );


const {

    obtenerCatalogoAgencia,

    validarPromocionAgencia

} = require(
    "../controllers/publicCatalogController"
);

const {

    consultarDisponibilidadAgencia

} = require(
    "../controllers/publicDisponibilidadController"
);

 const {

    crearReservacionPublica,
    consultarReservacionPublica

} = require(
    "../controllers/publicReservacionController"
);

/* =========================================================
   AVYNEXO - AISLAMIENTO PÚBLICO POR SUBDOMINIO
========================================================= */

const {
    verificarAgenciaPublicaDelDominio
} = require(
    "../middleware/verificarAgenciaPublicaDominioMiddleware"
);


const router =
    express.Router();

/* =========================================================
   AVYNEXO - RUTAS CANÓNICAS DE PÁGINAS PÚBLICAS
========================================================= */

const RUTAS_CANONICAS_PUBLICAS =
    Object.freeze({

        "index.html":
            "/",

        "vehiculos.html":
            "/vehiculos",

        "nosotros.html":
            "/nosotros",

        "contacto.html":
            "/contacto"

    });

    /* =========================================================
   AVYNEXO - CONFIGURACIÓN SEO MULTIAGENCIA
========================================================= */

function configurarSeoPaginaPublica(
    req,
    res,
    nombreArchivo
) {

    const rutaCanonica =
        RUTAS_CANONICAS_PUBLICAS[
            nombreArchivo
        ];


    if (!rutaCanonica) {

        return;

    }


    const contexto =
        req.contextoDominio;


    const hostname =
        String(
            req.hostname || ""
        )
            .toLowerCase()
            .replace(/\.$/, "");


    /* -----------------------------------------------------
       VALIDAR CONTEXTO DE AGENCIA
    ----------------------------------------------------- */

    if (
        contexto?.tipo !== "agencia" ||
        !contexto.agencia
    ) {

        res.setHeader(
            "X-Robots-Tag",
            "noindex"
        );

        return;

    }


    const slug =
        contexto.agencia.slug;


    const patronSlug =
        /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;


    if (
        typeof slug !== "string" ||
        !patronSlug.test(slug)
    ) {

        res.setHeader(
            "X-Robots-Tag",
            "noindex"
        );

        return;

    }


    /* -----------------------------------------------------
       IDENTIFICAR DOMINIO OFICIAL DE PRODUCCIÓN
    ----------------------------------------------------- */

    const dominioOficial =
        `${slug}.avynexo.com`;


    if (
        hostname !== dominioOficial
    ) {

        res.setHeader(
            "X-Robots-Tag",
            "noindex"
        );

        return;

    }


    /* -----------------------------------------------------
       GENERAR URL CANÓNICA
    ----------------------------------------------------- */

    const urlCanonica =
        `https://${dominioOficial}${rutaCanonica}`;


    res.setHeader(
        "Link",
        `<${urlCanonica}>; rel="canonical"`
    );

}
/* =========================================================
   FUNCIÓN PARA MOSTRAR PÁGINAS PÚBLICAS
========================================================= */

function mostrarPaginaPublica(
    nombreArchivo
) {

    return (
        req,
        res
    ) => {

        configurarSeoPaginaPublica(
            req,
            res,
            nombreArchivo
        );


        return res.sendFile(
            path.join(
                __dirname,
                "..",
                nombreArchivo
            )
        );

    };

}


/* =========================================================
   AVYNEXO - DIRECCIONES PÚBLICAS LIMPIAS

   Los archivos HTML originales se conservan.
   Las nuevas rutas se habilitan para agencias
   y para las pruebas locales.
========================================================= */

function mostrarPaginaLimpiaAgencia(
    nombreArchivo
) {

    const mostrarPagina =
        mostrarPaginaPublica(
            nombreArchivo
        );

    return (req, res, next) => {

        const tipo =
            req.contextoDominio?.tipo;

        if (
            tipo !== "agencia" &&
            tipo !== "local"
        ) {

            return next();

        }

        return mostrarPagina(
            req,
            res
        );

    };

}

/* =========================================================
   AVYNEXO - REDIRECCIONES SEO DE URL ANTIGUAS
========================================================= */

function redirigirPaginaPublicaAnterior(
    rutaDestino,
    nombreArchivo
) {

    const mostrarPagina =
        mostrarPaginaPublica(
            nombreArchivo
        );

    return (req, res) => {

        if (
            req.contextoDominio?.tipo !== "agencia"
        ) {

            return mostrarPagina(
                req,
                res
            );

        }


        const posicionConsulta =
            req.originalUrl.indexOf("?");


        const consulta =
            posicionConsulta >= 0

                ? req.originalUrl.slice(
                    posicionConsulta
                )

                : "";


        return res.redirect(
            301,
            rutaDestino + consulta
        );

    };

}

/* =========================================================
   INICIO DEL SUBDOMINIO
========================================================= */

router.get(
    "/",
    (req, res, next) => {

        if (
            req.contextoDominio?.tipo !== "agencia"
        ) {

            return next();

        }

        return mostrarPaginaPublica(
            "index.html"
        )(req, res);

    }
);

/* =========================================================
   CATÁLOGO Y RESERVACIONES
========================================================= */

router.get(
    "/vehiculos",
    mostrarPaginaLimpiaAgencia(
        "vehiculos.html"
    )
);

router.get(
    "/reserva",
    mostrarPaginaLimpiaAgencia(
        "reserva.html"
    )
);

router.get(
    "/confirmacion",
    mostrarPaginaLimpiaAgencia(
        "confirmacion.html"
    )
);

router.get(
    "/mis-reservas",
    mostrarPaginaLimpiaAgencia(
        "mis-reservas.html"
    )
);

/* =========================================================
   INFORMACIÓN DE LA AGENCIA
========================================================= */

router.get(
    "/nosotros",
    mostrarPaginaLimpiaAgencia(
        "nosotros.html"
    )
);

router.get(
    "/contacto",
    mostrarPaginaLimpiaAgencia(
        "contacto.html"
    )
);



/* =========================================================
   PÁGINAS PÚBLICAS - FASE 1
========================================================= */

router.get(
    "/index.html",
    redirigirPaginaPublicaAnterior(
        "/",
        "index.html"
    )
);


router.get(
    "/vehiculos.html",
    redirigirPaginaPublicaAnterior(
        "/vehiculos",
        "vehiculos.html"
    )
);


router.get(
    "/reserva.html",
    mostrarPaginaPublica(
        "reserva.html"
    )
);


router.get(
    "/confirmacion.html",
    mostrarPaginaPublica(
        "confirmacion.html"
    )
);


router.get(
    "/mis-reservas.html",
    mostrarPaginaPublica(
        "mis-reservas.html"
    )
);


router.get(
    "/nosotros.html",
    redirigirPaginaPublicaAnterior(
        "/nosotros",
        "nosotros.html"
    )
);


router.get(
    "/contacto.html",
    redirigirPaginaPublicaAnterior(
        "/contacto",
        "contacto.html"
    )
);



/* =========================================================
   AVYNEXO - API PÚBLICA PROTEGIDA POR SUBDOMINIO
========================================================= */

/* CATÁLOGO */

router.get(
    "/api/agencias/:slug/catalogo",

    verificarAgenciaPublicaDelDominio,

    obtenerCatalogoAgencia
);

/* VALIDAR PROMOCIÓN */

router.post(
    "/api/agencias/:slug/promociones/validar",

    verificarAgenciaPublicaDelDominio,

    validarPromocionAgencia
);

/* DISPONIBILIDAD */

router.get(
    "/api/agencias/:slug/disponibilidad",

    verificarAgenciaPublicaDelDominio,

    consultarDisponibilidadAgencia
);

/* CONSULTAR RESERVACIÓN */

router.post(
    "/api/agencias/:slug/reservaciones/consulta",

    verificarAgenciaPublicaDelDominio,

    consultarReservacionPublica
);

/* CREAR RESERVACIÓN */

router.post(
    "/api/agencias/:slug/reservaciones",

    verificarAgenciaPublicaDelDominio,

    crearReservacionPublica
);


/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports =
    router;