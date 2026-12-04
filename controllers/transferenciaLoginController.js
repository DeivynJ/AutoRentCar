
"use strict";

const {
    consumirTransferencia
} = require(
    "../services/transferenciaLoginAgenciaService"
);

const PATRON_TOKEN = /^[a-f0-9]{64}$/;

function aplicarCabecerasSeguras(res) {
    res.setHeader(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, private"
    );

    res.setHeader("Pragma", "no-cache");
    res.setHeader("Referrer-Policy", "no-referrer");

    res.setHeader(
        "Content-Security-Policy",
        [
            "default-src 'none'",
            "script-src 'self'",
            "connect-src 'self'",
            "style-src 'self'",
            "base-uri 'none'",
            "form-action 'none'",
            "frame-ancestors 'none'"
        ].join("; ")
    );
}

function dominioDeAgenciaValido(req) {
    const contexto = req.contextoDominio;

    return (
        contexto?.tipo === "agencia" &&
        Number.isSafeInteger(
            Number(contexto.agencia?.id)
        ) &&
        Number(contexto.agencia.id) > 0 &&
        typeof contexto.agencia.slug === "string"
    );
}

function mostrarTransferenciaLogin(req, res) {
    aplicarCabecerasSeguras(res);

    if (!dominioDeAgenciaValido(req)) {
        return res.status(404).send(
            "Acceso no disponible."
        );
    }

    return res.render(
        "auth/transferencia",
        {
            titulo: "Acceso seguro a AVYNEXO"
        }
    );
}

async function procesarTransferenciaLogin(req, res) {
    aplicarCabecerasSeguras(res);

    if (!dominioDeAgenciaValido(req)) {
        return res.status(404).json({
            ok: false
        });
    }

    const token = req.body?.token;

    if (
        typeof token !== "string" ||
        !PATRON_TOKEN.test(token)
    ) {
        return res.status(401).json({
            ok: false
        });
    }

    try {
        const usuario =
            await consumirTransferencia({
                token,
                contextoDominio:
                    req.contextoDominio
            });

        if (!usuario) {
            return res.status(401).json({
                ok: false
            });
        }

        // Evitar reutilizar una sesión anterior.
        await new Promise((resolve, reject) => {
            req.session.regenerate(error => {
                if (error) return reject(error);
                resolve();
            });
        });

        // Mantener la estructura de sesión de AVYNEXO.
        req.session.usuario = {
    id: usuario.id,

    versionAutenticacion:
        usuario.versionAutenticacion,

    agenciaId: usuario.agenciaId,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            correo: usuario.correo,
            foto_perfil:
                usuario.foto_perfil || null,
            rolId: usuario.rolId,
            rolNombre: usuario.rolNombre,
            rolCodigo: usuario.rolCodigo,
            rolNivel: usuario.rolNivel
        };

        
        /* =================================================
           CONFIRMAR ALMACENAMIENTO DE SESIÓN
        ================================================= */

        try {

            await new Promise((resolve, reject) => {

                req.session.save(error => {

                    if (error) return reject(error);

                    resolve();

                });

            });

        } catch (error) {

            delete req.session.usuario;

            await new Promise(resolve => {

                req.session.destroy(errorCierre => {

                    if (errorCierre) {

                        console.error(
                            "Error limpiando sesión fallida:",
                            errorCierre.code || errorCierre.name
                        );

                    }

                    resolve();

                });

            });

            res.clearCookie("autorentcar.sid", {

                path: "/",

                httpOnly: true,

                sameSite: "lax",

                secure:
                    process.env.NODE_ENV === "production"

            });

            throw error;

        }


        return res.status(200).json({
            ok: true,
            destino: "/panel"
        });

    } catch (error) {
        console.error(
            "Error completando transferencia de login:",
            error.message
        );

        return res.status(503).json({
            ok: false
        });
    }
}

module.exports = {
    mostrarTransferenciaLogin,
    procesarTransferenciaLogin
};
