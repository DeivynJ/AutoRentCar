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
   FUNCIÓN PARA MOSTRAR PÁGINAS PÚBLICAS
========================================================= */

function mostrarPaginaPublica(
    nombreArchivo
) {

    return (
        req,
        res
    ) => {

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
    mostrarPaginaPublica(
        "index.html"
    )
);


router.get(
    "/vehiculos.html",
    mostrarPaginaPublica(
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
    mostrarPaginaPublica(
        "nosotros.html"
    )
);


router.get(
    "/contacto.html",
    mostrarPaginaPublica(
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