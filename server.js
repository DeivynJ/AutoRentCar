/* =========================================================
   AUTORENTCAR - SERVIDOR PRINCIPAL
========================================================= */

const path = require("path");

const express = require("express");

const session = require(
    "express-session"
);

const MariaDbSessionStore = require(
    "./services/mariaDbSessionStore"
);


/* =========================================================
   VARIABLES DE ENTORNO
========================================================= */

require("dotenv").config();


/* =========================================================
   VALIDACIÓN DE CONFIGURACIÓN
========================================================= */

const variablesRequeridas = [
    "DB_HOST",
    "DB_USER",
    "DB_PASSWORD",
    "DB_NAME",
    "SESSION_SECRET"
];

const variablesFaltantes =
    variablesRequeridas.filter(
        (variable) =>
            !process.env[variable]
    );

if (variablesFaltantes.length > 0) {

    console.error(
        "❌ Faltan variables de entorno obligatorias:"
    );

    variablesFaltantes.forEach(
        (variable) => {
            console.error(
                `   - ${variable}`
            );
        }
    );

    process.exit(1);
}

/* =========================================================
   VALIDAR CLAVE DE SESIÓN
========================================================= */

const sessionSecret =
    String(
        process.env.SESSION_SECRET ||
        ""
    ).trim();


if (
    sessionSecret.length < 32
) {

    console.error(
        "❌ SESSION_SECRET debe tener al menos 32 caracteres."
    );

    process.exit(1);

}


/* =========================================================
   BASE DE DATOS
========================================================= */

const {
    pool,
    probarConexion
} = require(
    "./config/database"
);

const {
    formatoFechaHora
} = require(
    "./utils/formatters"
);

const {
    iniciarProgramadorAlertasSuscripcion
} = require(
    "./services/programadorAlertasSuscripcionService"
);

const {
    iniciarProgramadorAlertasReservacion
} = require(
    "./services/programadorAlertasReservacionService"
);


/* =========================================================
   RUTAS
========================================================= */

const authRoutes = require(
    "./routes/authRoutes"
);

const comercialRoutes = require(
    "./routes/comercialRoutes"
);

const adminRoutes = require(
    "./routes/adminRoutes"
);

const panelRoutes = require(
    "./routes/panelRoutes"
);

const sucursalRoutes = require(
    "./routes/sucursalRoutes"
);

const vehiculoRoutes = require(
    "./routes/vehiculoRoutes"
);

const publicRoutes = require(
    "./routes/publicRoutes"
);

const pagoPublicoRoutes = require(
    "./routes/pagoPublicoRoutes"
);

const {
    validarOrigenMismaAplicacion
} = require(
    "./middleware/validarOrigenMiddleware"
);

/* =========================================================
   AVYNEXO - CONTEXTO DE DOMINIO
========================================================= */

const {
    cargarContextoDominio
} = require(
    "./middleware/contextoDominioMiddleware"
);

const {
    restringirAdminAlDominioPrincipal
} = require(
    "./middleware/restringirAdminDominioMiddleware"
);

/* =========================================================
   APLICACIÓN
========================================================= */

const app = express();

/*
 * Nginx se comunica con Node desde loopback.
 * Permitimos que Express use correctamente
 * X-Forwarded-Proto y demás cabeceras del proxy.
 */
app.set(
    "trust proxy",
    "loopback"
);

app.disable(
    "x-powered-by"
);

app.use(
    (req, res, next) => {

        res.setHeader(
            "X-Content-Type-Options",
            "nosniff"
        );

        res.setHeader(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
);

res.setHeader(
    "X-Frame-Options",
    "SAMEORIGIN"
);

res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
);

        next();

    }
);

const PORT =
    Number(
        process.env.PORT
    ) || 3000;


/* =========================================================
   EJS
========================================================= */

app.set(
    "view engine",
    "ejs"
);

app.set(
    "views",
    path.join(
        __dirname,
        "views"
    )
);

/* =========================================================
   FUNCIONES DISPONIBLES EN LAS VISTAS
========================================================= */

app.locals.formatoFechaHora =
    formatoFechaHora;


/* =========================================================
   ARCHIVOS PÚBLICOS
========================================================= */

app.use(
    "/css",
    express.static(
        path.join(
            __dirname,
            "css"
        )
    )
);

app.use(
    "/js",
    express.static(
        path.join(
            __dirname,
            "js"
        )
    )
);

app.use(
    "/img",
    express.static(
        path.join(
            __dirname,
            "img"
        )
    )
);

app.use(
    "/videos",
    express.static(
        path.join(
            __dirname,
            "videos"
        )
    )
);

/* =========================================================
   AVYNEXO - FAVICON GLOBAL
========================================================= */

app.get("/favicon.ico", (req, res) => {

    return res.sendFile(
        path.join(
            __dirname,
            "img",
            "logo",
            "favicon.ico"
        )
    );

});

/* =========================================================
   PARSERS
========================================================= */

app.use(
    express.urlencoded({
        extended: true
    })
);

app.use(
    express.json()
);

/* =========================================================
   AVYNEXO - TIEMPO MÁXIMO DE INACTIVIDAD
========================================================= */

const TIEMPO_INACTIVIDAD_MS =
    20 * 60 * 1000; 

const sessionStore =
    new MariaDbSessionStore({
        pool,
        ttlMs: TIEMPO_INACTIVIDAD_MS
    });

app.use(
    session({

name:
    "autorentcar.sid",

store:
    sessionStore,

secret:
    process.env.SESSION_SECRET,

        resave:
            false,

        saveUninitialized:
            false,

        cookie: {

            httpOnly:
                true,

            sameSite:
                "lax",

            secure:
                process.env.NODE_ENV ===
                "production"
        }
    })
);

/* =========================================================
   AVYNEXO - INVALIDAR SESIONES ANTIGUAS
========================================================= */

app.use((req, res, next) => {

    const sesion = req.session;

    if (!sesion?.usuario) {
        return next();
    }

    const duracionAnterior =
        sesion.cookie?.originalMaxAge;

    /*
     * Las sesiones creadas anteriormente
     * podían durar hasta ocho horas.
     *
     * Se invalidan para aplicar la nueva
     * política sin conservar sesiones antiguas.
     */

    if (
        typeof duracionAnterior === "number" &&
        duracionAnterior > TIEMPO_INACTIVIDAD_MS
    ) {

        return sesion.destroy((error) => {

            if (error) {
                return next(error);
            }

            res.clearCookie(
                "autorentcar.sid",
                { path: "/" }
            );

            return res.redirect(
                303,
                "/login"
            );

        });

    }

    return next();

});

/* =========================================================
   AVYNEXO - IDENTIFICAR DOMINIO DE CADA SOLICITUD

   Debe ejecutarse después de las sesiones
   y antes de las rutas de la aplicación.
========================================================= */

app.use(
    cargarContextoDominio
);

/* =========================================================
   NO CACHEAR ÁREAS PRIVADAS
========================================================= */

app.use(
    (req, res, next) => {

        const rutaPrivada =
            req.path === "/admin" ||
            req.path.startsWith(
                "/admin/"
            ) ||
            req.path === "/panel" ||
            req.path.startsWith(
                "/panel/"
            );


        if (rutaPrivada) {

            res.setHeader(
                "Cache-Control",
                "no-store, no-cache, must-revalidate, private"
            );

            res.setHeader(
                "Pragma",
                "no-cache"
            );

            res.setHeader(
                "Expires",
                "0"
            );

        }


        next();

    }
);


/* =========================================================
   RUTAS
========================================================= */

app.use(
    authRoutes
);


/* =========================================================
   VALIDACIÓN DE ORIGEN - SUPERADMIN
========================================================= */

app.use(
    "/admin",
    validarOrigenMismaAplicacion
);

/*
 * Restringir todas las rutas administrativas
 * al dominio principal de AVYNEXO.
 *
 * También protege las rutas registradas
 * posteriormente en otros routers.
 */

app.use(
    "/admin",
    restringirAdminAlDominioPrincipal
);

app.use(
    adminRoutes
);


/* =========================================================
   VALIDACIÓN DE ORIGEN - PANEL DE AGENCIA
========================================================= */

app.use(
    "/panel",
    validarOrigenMismaAplicacion
);

app.use(
    panelRoutes
);


app.use(
    sucursalRoutes
);

app.use(
    vehiculoRoutes
);

app.use(
    publicRoutes
);

app.use(
    pagoPublicoRoutes
);

/* =========================================================
   AVYNEXO - PÁGINA COMERCIAL PRINCIPAL
========================================================= */

app.use(
    comercialRoutes
);


/* =========================================================
   INICIAR SERVIDOR
========================================================= */

async function iniciarServidor() {

    try {

        /*
         * Primero verificamos que MariaDB
         * esté disponible.
         */
        await probarConexion();

        /*
         * Solo iniciamos Express cuando
         * la base de datos respondió.
         */
        app.listen(
    PORT,
    process.env.NODE_ENV === "production"
        ? "127.0.0.1"
        : "0.0.0.0",
    () => {

        console.log(
            `🚗 AVYNEXO ejecutándose en http://localhost:${PORT}`
        );

        /*
         * Express ya está iniciado y MariaDB
         * respondió correctamente.
         *
         * Ahora activamos la revisión automática
         * de suscripciones.
         */
        iniciarProgramadorAlertasSuscripcion();
        iniciarProgramadorAlertasReservacion();

    }
);

    } catch (error) {

        console.error(
            "❌ AVYNEXO no pudo iniciar."
        );

        console.error(
            "Verifica la conexión con MariaDB y las variables del archivo .env."
        );

        process.exit(1);
    }

}
/* =========================================================
   EJECUCIÓN
========================================================= */

iniciarServidor();
