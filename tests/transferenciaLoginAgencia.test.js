
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const {
    crearServicioTransferenciaLoginAgencia
} = require("../services/transferenciaLoginAgenciaService");

/*
 * Base de datos simulada.
 * No utiliza MariaDB ni crea sesiones reales.
 */

function crearBaseSimulada({ autorizado = true } = {}) {
    const transferencias = [];
    let siguienteId = 1;

    const usuario = {
    id: 11,
    agencia_id: 2,
    version_autenticacion: 2,
        nombre: "Usuario",
        apellido: "De prueba",
        correo: "usuario@example.invalid",
        foto_perfil: null,
        rol_id: 3,
        rol_nombre: "Administrador de agencia",
        rol_codigo: "admin_agencia",
        rol_nivel: 50,
        agencia_slug: "the-nenerentcar"
    };

    const conexion = {
        async beginTransaction() {},
        async commit() {},
        async rollback() {},
        release() {},

        async query(sql, parametros = []) {
            const consulta = String(sql)
                .replace(/\s+/g, " ")
                .trim()
                .toLowerCase();

            if (
                consulta.includes("select a.slug") &&
                consulta.includes("from usuarios u")
            ) {
                return autorizado &&
    parametros[2] === usuario.version_autenticacion

    ? [{ slug: usuario.agencia_slug }]
    : [];
            }

            if (
                consulta.startsWith(
                    "insert into transferencias_login_agencia"
                )
            ) {
                transferencias.push({
                    id: siguienteId++,
                    usuario_id: parametros[0],
                    agencia_id: parametros[1],
                    token_hash: parametros[2],
                    fecha_expiracion: Date.now() + 60000,
                    fecha_consumo: null
                });

                return { affectedRows: 1 };
            }

            if (
                consulta.includes(
                    "from transferencias_login_agencia t"
                )
            ) {
                const fila = transferencias.find(t =>
                    t.token_hash === parametros[0] &&
                    t.fecha_consumo === null &&
                    t.fecha_expiracion > Date.now()
                );

                return fila && autorizado
                    ? [{
                        ...usuario,
                        transferencia_id: fila.id
                    }]
                    : [];
            }

            if (
                consulta.startsWith(
                    "update transferencias_login_agencia"
                )
            ) {
                const fila = transferencias.find(t =>
                    t.id === Number(parametros[0]) &&
                    t.fecha_consumo === null &&
                    t.fecha_expiracion > Date.now()
                );

                if (!fila) {
                    return { affectedRows: 0 };
                }

                fila.fecha_consumo = Date.now();

                return { affectedRows: 1 };
            }

            throw new Error(
                "Consulta no simulada: " +
                consulta.slice(0, 90)
            );
        }
    };

    return {
        transferencias,

        servicio: crearServicioTransferenciaLoginAgencia({
            obtenerConexion: async () => conexion
        })
    };
}

const dominioCorrecto = {
    tipo: "agencia",
    agencia: {
        id: 2,
        slug: "the-nenerentcar"
    }
};

async function emitir(servicio) {
    return servicio.emitirTransferencia({
        usuarioId: 11,
        agenciaId: 2,
        versionAutenticacion: 2
    });
}

test("emite token seguro y guarda solo su hash", async () => {
    const bd = crearBaseSimulada();
    const transferencia = await emitir(bd.servicio);

    assert.match(transferencia.token, /^[a-f0-9]{64}$/);
    assert.equal(transferencia.slug, "the-nenerentcar");
    assert.equal(transferencia.duracionSegundos, 60);
    assert.equal(bd.transferencias.length, 1);

    assert.equal(
        bd.transferencias[0].token_hash,
        crypto.createHash("sha256")
            .update(transferencia.token)
            .digest("hex")
    );

    assert.ok(
        !JSON.stringify(bd.transferencias)
            .includes(transferencia.token)
    );
});

test("genera tokens diferentes en cada emisión", async () => {
    const bd = crearBaseSimulada();

    const primero = await emitir(bd.servicio);
    const segundo = await emitir(bd.servicio);

    assert.notEqual(primero.token, segundo.token);
});

test("permite acceso desde la agencia correcta", async () => {
    const bd = crearBaseSimulada();
    const { token } = await emitir(bd.servicio);

    const usuario = await bd.servicio.consumirTransferencia({
        token,
        contextoDominio: dominioCorrecto
    });

    assert.equal(usuario.id, 11);
    assert.equal(usuario.versionAutenticacion, 2);
    assert.equal(usuario.agenciaId, 2);
    assert.equal(usuario.rolCodigo, "admin_agencia");
    assert.notEqual(
        bd.transferencias[0].fecha_consumo,
        null
    );
});

test("impide utilizar el mismo token dos veces", async () => {
    const bd = crearBaseSimulada();
    const { token } = await emitir(bd.servicio);

    const datos = {
        token,
        contextoDominio: dominioCorrecto
    };

    assert.ok(
        await bd.servicio.consumirTransferencia(datos)
    );

    assert.equal(
        await bd.servicio.consumirTransferencia(datos),
        null
    );
});

test("rechaza otra agencia sin consumir el token", async () => {
    const bd = crearBaseSimulada();
    const { token } = await emitir(bd.servicio);

    const incorrecto = {
        tipo: "agencia",
        agencia: {
            id: 3,
            slug: "otra-agencia"
        }
    };

    assert.equal(
        await bd.servicio.consumirTransferencia({
            token,
            contextoDominio: incorrecto
        }),
        null
    );

    assert.equal(
        bd.transferencias[0].fecha_consumo,
        null
    );

    assert.ok(
        await bd.servicio.consumirTransferencia({
            token,
            contextoDominio: dominioCorrecto
        })
    );
});

test("rechaza slug incorrecto aunque coincida el ID", async () => {
    const bd = crearBaseSimulada();
    const { token } = await emitir(bd.servicio);

    assert.equal(
        await bd.servicio.consumirTransferencia({
            token,
            contextoDominio: {
                tipo: "agencia",
                agencia: {
                    id: 2,
                    slug: "otra-agencia"
                }
            }
        }),
        null
    );
});

test("rechaza tokens vencidos", async () => {
    const bd = crearBaseSimulada();
    const { token } = await emitir(bd.servicio);

    bd.transferencias[0].fecha_expiracion =
        Date.now() - 1;

    assert.equal(
        await bd.servicio.consumirTransferencia({
            token,
            contextoDominio: dominioCorrecto
        }),
        null
    );
});

test("rechaza tokens inválidos y dominios sin agencia", async () => {
    const bd = crearBaseSimulada();
    const { token } = await emitir(bd.servicio);

    assert.equal(
        await bd.servicio.consumirTransferencia({
            token: "invalido",
            contextoDominio: dominioCorrecto
        }),
        null
    );

    assert.equal(
        await bd.servicio.consumirTransferencia({
            token,
            contextoDominio: { tipo: "plataforma" }
        }),
        null
    );
});

test("rechaza transferencias de usuarios no autorizados", async () => {
    const bd = crearBaseSimulada({
        autorizado: false
    });

    await assert.rejects(
        emitir(bd.servicio)
    );

    assert.equal(
        bd.transferencias.length,
        0
    );
});

test(
    "rechaza emitir una transferencia con una versión anterior",
    async () => {

        const bd = crearBaseSimulada();

        await assert.rejects(
            bd.servicio.emitirTransferencia({
                usuarioId: 11,
                agenciaId: 2,
                versionAutenticacion: 1
            })
        );

        assert.equal(
            bd.transferencias.length,
            0
        );

    }
);