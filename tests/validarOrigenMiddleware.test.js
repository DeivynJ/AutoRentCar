const test =
    require("node:test");

const assert =
    require("node:assert/strict");

const {
    validarOrigenMismaAplicacion
} = require(
    "../middleware/validarOrigenMiddleware"
);


/* =========================================================
   CREAR REQUEST FICTICIO
========================================================= */


function crearRequest({

    method = "POST",

    origin = null,

    referer = null,

    protocol = "http",

    host = "localhost:3000",

    contextoDominio = {
        tipo: "local",
        agencia: null
    }

} = {}) {

    return {

        method,

        protocol,

        hostname:
            new URL(
                `${protocol}://${host}`
            ).hostname,

        contextoDominio,

        get(nombre) {

            const encabezado =
                String(nombre)
                    .toLowerCase();

            if (
                encabezado === "host"
            ) {

                return host;

            }

            if (
                encabezado === "origin"
            ) {

                return origin;

            }

            if (
                encabezado === "referer"
            ) {

                return referer;

            }

            return undefined;

        }

    };

}



/* =========================================================
   CREAR RESPONSE FICTICIO
========================================================= */

function crearResponse() {

    return {

        statusCode:
            200,

        contenido:
            null,

        status(codigo) {

            this.statusCode =
                codigo;

            return this;

        },

        send(contenido) {

            this.contenido =
                contenido;

            return this;

        }

    };

}


/* =========================================================
   GET DEBE PASAR
========================================================= */

test(
    "permite métodos seguros sin validar origen",
    () => {

        const req =
            crearRequest({
                method:
                    "GET"
            });

        const res =
            crearResponse();

        let siguiente =
            false;


        validarOrigenMismaAplicacion(
            req,
            res,
            () => {

                siguiente =
                    true;

            }
        );


        assert.equal(
            siguiente,
            true
        );

        assert.equal(
            res.statusCode,
            200
        );

    }
);


/* =========================================================
   LOCALHOST DEBE PASAR
========================================================= */

test(
    "permite POST desde localhost",
    () => {

        const req =
            crearRequest({
                method:
                    "POST",

                origin:
                    "http://localhost:3000"
            });

        const res =
            crearResponse();

        let siguiente =
            false;


        validarOrigenMismaAplicacion(
            req,
            res,
            () => {

                siguiente =
                    true;

            }
        );


        assert.equal(
            siguiente,
            true
        );

        assert.equal(
            res.statusCode,
            200
        );

    }
);


/* =========================================================
   REFERER LOCAL DEBE PASAR
========================================================= */

test(
    "utiliza Referer cuando Origin no está disponible",
    () => {

        const req =
            crearRequest({
                method:
                    "POST",

                referer:
                    "http://localhost:3000/panel"
            });

        const res =
            crearResponse();

        let siguiente =
            false;


        validarOrigenMismaAplicacion(
            req,
            res,
            () => {

                siguiente =
                    true;

            }
        );


        assert.equal(
            siguiente,
            true
        );

        assert.equal(
            res.statusCode,
            200
        );

    }
);


/* =========================================================
   ORIGEN EXTERNO DEBE BLOQUEARSE
========================================================= */

test(
    "rechaza POST desde un origen externo",
    () => {

        const req =
            crearRequest({
                method:
                    "POST",

                origin:
                    "https://sitio-malicioso.example"
            });

        const res =
            crearResponse();

        let siguiente =
            false;


        validarOrigenMismaAplicacion(
            req,
            res,
            () => {

                siguiente =
                    true;

            }
        );


        assert.equal(
            siguiente,
            false
        );

        assert.equal(
            res.statusCode,
            403
        );

        assert.equal(
            res.contenido,
            "La solicitud fue rechazada por seguridad."
        );

    }
);


/* =========================================================
   SIN ORIGIN NI REFERER DEBE BLOQUEARSE
========================================================= */

test(
    "rechaza POST sin Origin ni Referer",
    () => {

        const req =
            crearRequest({
                method:
                    "POST"
            });

        const res =
            crearResponse();

        let siguiente =
            false;


        validarOrigenMismaAplicacion(
            req,
            res,
            () => {

                siguiente =
                    true;

            }
        );


        assert.equal(
            siguiente,
            false
        );

        assert.equal(
            res.statusCode,
            403
        );

    }
);


/* =========================================================
   AVYNEXO - PRUEBAS DE ORIGEN POR SUBDOMINIO
========================================================= */

test(
    "permite POST del mismo subdominio verificado",
    () => {

        const req = crearRequest({
            protocol: "https",
            host: "the-nenerentcar.avynexo.com",
            origin: "https://the-nenerentcar.avynexo.com",
            contextoDominio: {
                tipo: "agencia",
                agencia: {
                    id: 7,
                    slug: "the-nenerentcar"
                }
            }
        });

        const res = crearResponse();

        let autorizado = false;

        validarOrigenMismaAplicacion(
            req,
            res,
            () => {
                autorizado = true;
            }
        );

        assert.equal(autorizado, true);
        assert.equal(res.statusCode, 200);

    }
);

test(
    "rechaza POST desde otra agencia",
    () => {

        const req = crearRequest({
            protocol: "https",
            host: "the-nenerentcar.avynexo.com",
            origin: "https://otra-agencia.avynexo.com",
            contextoDominio: {
                tipo: "agencia",
                agencia: {
                    id: 7,
                    slug: "the-nenerentcar"
                }
            }
        });

        const res = crearResponse();

        let autorizado = false;

        validarOrigenMismaAplicacion(
            req,
            res,
            () => {
                autorizado = true;
            }
        );

        assert.equal(autorizado, false);
        assert.equal(res.statusCode, 403);

    }
);

test(
    "rechaza POST del dominio principal hacia una agencia",
    () => {

        const req = crearRequest({
            protocol: "https",
            host: "the-nenerentcar.avynexo.com",
            origin: "https://avynexo.com",
            contextoDominio: {
                tipo: "agencia",
                agencia: {
                    id: 7,
                    slug: "the-nenerentcar"
                }
            }
        });

        const res = crearResponse();

        let autorizado = false;

        validarOrigenMismaAplicacion(
            req,
            res,
            () => {
                autorizado = true;
            }
        );

        assert.equal(autorizado, false);
        assert.equal(res.statusCode, 403);

    }
);

test(
    "rechaza Origin invalido aunque Referer sea valido",
    () => {

        const req = crearRequest({
            origin: "null",
            referer: "http://localhost:3000/panel"
        });

        const res = crearResponse();

        let autorizado = false;

        validarOrigenMismaAplicacion(
            req,
            res,
            () => {
                autorizado = true;
            }
        );

        assert.equal(autorizado, false);
        assert.equal(res.statusCode, 403);

    }
);

test(
    "rechaza POST sin contexto de dominio",
    () => {

        const req = crearRequest({
            origin: "http://localhost:3000",
            contextoDominio: null
        });

        const res = crearResponse();

        let autorizado = false;

        validarOrigenMismaAplicacion(
            req,
            res,
            () => {
                autorizado = true;
            }
        );

        assert.equal(autorizado, false);
        assert.equal(res.statusCode, 403);

    }
);
