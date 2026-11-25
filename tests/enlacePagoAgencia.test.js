
const test = require("node:test");
const assert = require("node:assert/strict");

const {
    construirEnlacePagoAgencia
} = require("../utils/enlacePagoAgencia");

const TOKEN_FICTICIO = "d".repeat(64);
const SLUG = "the-nenerentcar";

/*
 * Cambiar NODE_ENV solo dentro de una prueba
 * y restaurar su valor al finalizar.
 */

function ejecutarEnEntorno(entorno, comprobar) {

    const anterior = process.env.NODE_ENV;

    try {
        process.env.NODE_ENV = entorno;
        comprobar();
    } finally {
        if (anterior === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = anterior;
        }
    }
}

test("genera enlace HTTPS en producción", () => {

    ejecutarEnEntorno("production", () => {

        const enlace = construirEnlacePagoAgencia(
            SLUG,
            TOKEN_FICTICIO,
            "https://avynexo.com"
        );

        assert.equal(
            enlace,
            `https://${SLUG}.avynexo.com/pago/${TOKEN_FICTICIO}`
        );
    });
});

test("rechaza localhost en producción", () => {

    ejecutarEnEntorno("production", () => {

        assert.throws(() => {
            construirEnlacePagoAgencia(
                SLUG,
                TOKEN_FICTICIO,
                "http://localhost:3000"
            );
        });
    });
});

test("rechaza HTTP en producción", () => {

    ejecutarEnEntorno("production", () => {

        assert.throws(() => {
            construirEnlacePagoAgencia(
                SLUG,
                TOKEN_FICTICIO,
                "http://avynexo.com"
            );
        });
    });
});

test("permite subdominios localhost en desarrollo", () => {

    ejecutarEnEntorno("development", () => {

        const enlace = construirEnlacePagoAgencia(
            SLUG,
            TOKEN_FICTICIO,
            "http://localhost:3000"
        );

        assert.equal(
            enlace,
            `http://${SLUG}.localhost:3000/pago/${TOKEN_FICTICIO}`
        );
    });
});

test("rechaza dominios externos", () => {

    ejecutarEnEntorno("development", () => {

        assert.throws(() => {
            construirEnlacePagoAgencia(
                SLUG,
                TOKEN_FICTICIO,
                "https://dominio-externo.com"
            );
        });
    });
});

test("rechaza slugs y tokens inválidos", () => {

    ejecutarEnEntorno("development", () => {

        assert.throws(() => {
            construirEnlacePagoAgencia(
                "otra.agencia",
                TOKEN_FICTICIO,
                "https://avynexo.com"
            );
        });

        assert.throws(() => {
            construirEnlacePagoAgencia(
                SLUG,
                "token-invalido",
                "https://avynexo.com"
            );
        });
    });
});
