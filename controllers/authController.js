const bcrypt = require("bcrypt");

const {
    pool
} = require("../config/database");

const {
    emitirTransferencia
} = require("../services/transferenciaLoginAgenciaService");

const {

    obtenerUrlComercial

} = require(
    "../utils/urlComercial"
);


const {

    renderizarInicioComercial

} = require(
    "./comercialController"
);

const MENSAJE_LOGIN_INVALIDO =
    "No fue posible iniciar sesión con las credenciales proporcionadas.";

const HASH_PASSWORD_FICTICIO =
    bcrypt.hashSync(
        "AUTORENTCAR_COMPARACION_SEGURA_NO_USAR",
        12
    );


/* =========================================================
   MOSTRAR ERROR DE ACCESO EN LA PÁGINA COMERCIAL
========================================================= */

function renderizarErrorAcceso(
    req,
    res,
    estadoHttp,
    mensaje,
    aviso
) {

    res.setHeader(
        "Cache-Control",
        "no-store, private"
    );


    /*
     * Compatibilidad con solicitudes de acceso
     * provenientes de subdominios de agencias.
     */

    if (
        req.contextoDominio?.tipo === "agencia"
    ) {

        return res.redirect(

            303,

            obtenerUrlComercial(
                req,
                {
                    abrirLogin: true,
                    aviso
                }
            )

        );

    }


    return renderizarInicioComercial(

        req,

        res,

        {

            abrirLogin: true,

            errorLogin: mensaje,

            estadoHttp

        }

    );

}


/* =========================================================
   CREDENCIALES NO VÁLIDAS
========================================================= */

function renderizarLoginInvalido(
    req,
    res
) {

    return renderizarErrorAcceso(

        req,

        res,

        401,

        MENSAJE_LOGIN_INVALIDO,

        "login_invalido"

    );

}


/* =========================================================
   RUTA DE INICIO SEGÚN EL USUARIO
========================================================= */

function obtenerRutaInicioUsuario(
    usuario
) {

    if (!usuario) {
        return "/login";
    }

    if (
        usuario.rolCodigo ===
        "superadmin"
    ) {
        return "/admin";
    }

    if (
        Number(usuario.agenciaId) > 0
    ) {
        return "/panel";
    }

    return "/login";
}


/* =========================================================
   AVYNEXO - VALIDAR USUARIO SEGÚN DOMINIO
========================================================= */

function usuarioPuedeAccederDesdeDominio(
    usuario,
    contextoDominio
) {

    if (
        !usuario ||
        !contextoDominio
    ) {
        return false;
    }

    /*
     * Compatibilidad temporal:
     * el dominio principal y localhost
     * conservan el acceso actual.
     */

    if (
        contextoDominio.tipo === "plataforma" ||
        contextoDominio.tipo === "local"
    ) {
        return true;
    }

    /*
     * Para subdominios, el usuario
     * debe pertenecer a esa agencia.
     */

    if (
        contextoDominio.tipo !== "agencia" ||
        !contextoDominio.agencia
    ) {
        return false;
    }

    /*
     * El superadministrador no debe iniciar
     * sesión desde el dominio de una agencia.
     */

    if (
        usuario.rolCodigo === "superadmin"
    ) {
        return false;
    }

    const agenciaUsuarioId =
        Number(usuario.agenciaId);

    const agenciaDominioId =
        Number(contextoDominio.agencia.id);

    if (
        !Number.isSafeInteger(agenciaUsuarioId) ||
        agenciaUsuarioId <= 0 ||
        !Number.isSafeInteger(agenciaDominioId) ||
        agenciaDominioId <= 0
    ) {
        return false;
    }

    return (
        agenciaUsuarioId ===
        agenciaDominioId
    );

}
/* =========================================================
   AVYNEXO - COMPATIBILIDAD CON EL LOGIN ANTERIOR
========================================================= */

async function mostrarLogin(
    req,
    res
) {

    res.setHeader(
        "Cache-Control",
        "no-store, private"
    );


    const aviso =
        req.query.aviso === "suscripcion_vencida"

            ? "suscripcion_vencida"

            : null;


    return res.redirect(

        302,

        obtenerUrlComercial(
            req,
            {

                abrirLogin: true,

                aviso

            }
        )

    );

}
async function procesarLogin(req, res) {
    const correo = String(
        req.body.correo || ""
    )
        .trim()
        .toLowerCase();

    const password = String(
        req.body.password || ""
    );

    if (!correo || !password) {

        return renderizarErrorAcceso(

            req,

            res,

            400,

            "Completa el correo y la contraseña.",

            "campos_incompletos"

        );

    }

    let conexion;

    try {
        conexion = await pool.getConnection();

        const usuarios =
            await conexion.query(
                `
                SELECT
                    u.id,
                    u.agencia_id,
                    u.nombre,
                    u.apellido,
                    u.correo,
                    u.foto_perfil,
                    u.password_hash,
u.version_autenticacion,
u.estado,
u.intentos_fallidos,
u.bloqueado_hasta,
CASE
    WHEN
        u.bloqueado_hasta IS NOT NULL
        AND u.bloqueado_hasta > NOW()
    THEN 1
    ELSE 0
END AS bloqueo_temporal_activo,
                    r.id AS rol_id,
                    r.nombre AS rol_nombre,
                    r.codigo AS rol_codigo,
                    r.nivel AS rol_nivel,
                    r.activo AS rol_activo
                FROM usuarios u
                INNER JOIN roles r
                    ON r.id = u.rol_id
                WHERE u.correo = ?
                LIMIT 1
                `,
                [correo]
            );

        const usuario =
            usuarios[0] ||
            null;


        const hashComparacion =
            usuario?.password_hash ||
            HASH_PASSWORD_FICTICIO;


        const passwordCorrecta =
            await bcrypt.compare(
                password,
                hashComparacion
            );


        if (
            !usuario ||
            usuario.estado !== "activo" ||
            Number(usuario.rol_activo) !== 1 ||
            Number(
                usuario.bloqueo_temporal_activo
            ) === 1 ||
            (
                usuario.rol_codigo !==
                "superadmin" &&
                !usuario.agencia_id
            )
        ) {

            return renderizarLoginInvalido(
                req,
                res
            );

        }

        if (!passwordCorrecta) {

            await conexion.query(
                `
        UPDATE usuarios
        SET
            bloqueado_hasta =
                CASE
                    WHEN intentos_fallidos >= 4
                    THEN DATE_ADD(
                        NOW(),
                        INTERVAL 15 MINUTE
                    )
                    ELSE NULL
                END,

            intentos_fallidos =
                CASE
                    WHEN intentos_fallidos >= 4
                    THEN 0
                    ELSE LEAST(
                        intentos_fallidos + 1,
                        65535
                    )
                END

        WHERE id = ?
AND version_autenticacion = ?
AND estado = 'activo'
AND (
    bloqueado_hasta IS NULL
    OR bloqueado_hasta <= NOW()
)
`,
[
    usuario.id,
    Number(usuario.version_autenticacion)
]
            );


            return renderizarLoginInvalido(
                req,
                res
            );

        }
        /* =================================================
           VALIDAR AGENCIA ANTES DE CREAR LA SESIÓN
        ================================================= */

        const usuarioParaDominio = {

            rolCodigo:
                usuario.rol_codigo,

            agenciaId:
                usuario.agencia_id

        };

        if (
            !usuarioPuedeAccederDesdeDominio(
                usuarioParaDominio,
                req.contextoDominio
            )
        ) {

            return renderizarLoginInvalido(
                req,
                res
            );

        }

        /* =============================================
           TRANSFERENCIA DESDE EL DOMINIO PRINCIPAL
           HACIA EL SUBDOMINIO DE LA AGENCIA
        ============================================= */

        if (
            (
                req.contextoDominio?.tipo === "plataforma" ||
                (
                    req.contextoDominio?.tipo === "local" &&
                    process.env.NODE_ENV !== "production"
                )
            ) &&
            usuario.rol_codigo !== "superadmin"
        ) {

            // Registrar el inicio de sesión correcto.

            const resultadoAcceso = await conexion.query(
                `
                UPDATE usuarios
                SET
                    ultimo_acceso = NOW(),
                    intentos_fallidos = 0,
                    bloqueado_hasta = NULL
                WHERE id = ?
                AND version_autenticacion = ?
                AND estado = 'activo'
                AND (
                    bloqueado_hasta IS NULL
                    OR bloqueado_hasta <= NOW()
                )
                `,
                [
                    usuario.id,
                    Number(usuario.version_autenticacion)
                ]
            );

            if (Number(resultadoAcceso.affectedRows) !== 1) {

                return renderizarLoginInvalido(
                    req,
                    res
                );

            }


            /*
             * Liberar la conexión utilizada por el login
             * antes de solicitar otra para la transferencia.
             */
            conexion.release();
            conexion = null;

            /*
             * Invalidar cualquier sesión anterior
             * del dominio principal.
             *
             * La sesión definitiva se creará después
             * en el subdominio correspondiente.
             */
            await new Promise((resolve, reject) => {
                req.session.regenerate(error => {
                    if (error) return reject(error);
                    resolve();
                });
            });

            const transferencia = await emitirTransferencia({
                usuarioId: usuario.id,
                agenciaId: usuario.agencia_id,
                versionAutenticacion:
                    Number(usuario.version_autenticacion)
            });
            const { token, slug } = transferencia;

            // Evitar almacenar en caché la redirección.
            res.setHeader(
                "Cache-Control",
                "no-store, private"
            );

            res.setHeader(
                "Referrer-Policy",
                "no-referrer"
            );

            /*
             * POST /login -> GET /transferencia-login
             *
             * El token viajará en el fragmento (#),
             * no como parámetro de consulta HTTP.
             */
            const esEntornoLocal =
                req.contextoDominio?.tipo === "local" &&
                process.env.NODE_ENV !== "production";

            let urlTransferencia;

            if (esEntornoLocal) {

                const puerto = Number(process.env.PORT) || 3000;

                if (
                    !Number.isSafeInteger(puerto) ||
                    puerto < 1 ||
                    puerto > 65535
                ) {
                    throw new Error("Puerto local inválido.");
                }

                urlTransferencia =
                    `http://${slug}.localhost:${puerto}` +
                    `/transferencia-login#token=${token}`;

            } else {

                urlTransferencia =
                    `https://${slug}.avynexo.com` +
                    `/transferencia-login#token=${token}`;

            }

            return res.redirect(303, urlTransferencia);
        }

        /* =================================================
           REGISTRAR ACCESO ANTES DE CREAR LA SESIÓN
        ================================================= */

        
        const resultadoAcceso = await conexion.query(
            `
            UPDATE usuarios
            SET
                ultimo_acceso = NOW(),
                intentos_fallidos = 0,
                bloqueado_hasta = NULL
            WHERE id = ?
            AND version_autenticacion = ?
            AND estado = 'activo'
            AND (
                bloqueado_hasta IS NULL
                OR bloqueado_hasta <= NOW()
            )
            `,
            [
                usuario.id,
                Number(usuario.version_autenticacion)
            ]
        );

        if (Number(resultadoAcceso.affectedRows) !== 1) {

            return renderizarLoginInvalido(
                req,
                res
            );

        }


        conexion.release();
        conexion = null;


        /* =================================================
           REGENERAR SESIÓN
        ================================================= */

        await new Promise((resolve, reject) => {

            req.session.regenerate(error => {

                if (error) return reject(error);

                resolve();

            });

        });


        /* =================================================
           ESTABLECER USUARIO AUTENTICADO
        ================================================= */

        req.session.usuario = {

            id: usuario.id,

            versionAutenticacion:
                Number(usuario.version_autenticacion),

            agenciaId: usuario.agencia_id,

            nombre: usuario.nombre,

            apellido: usuario.apellido,

            correo: usuario.correo,

            foto_perfil:
                usuario.foto_perfil || null,

            rolId: usuario.rol_id,

            rolNombre: usuario.rol_nombre,

            rolCodigo: usuario.rol_codigo,

            rolNivel: usuario.rol_nivel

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


        return res.redirect(

            obtenerRutaInicioUsuario(
                req.session.usuario
            )

        );



    } catch (error) {
        console.error(
            "Error durante el inicio de sesión:",
            error
        );

        return renderizarErrorAcceso(

            req,

            res,

            500,

            "Ocurrió un error al iniciar sesión.",

            "error_acceso"

        );
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
}


/* =========================================================
   AVYNEXO - CIERRE SEGURO DE SESIÓN
========================================================= */

function cerrarSesion(
    req,
    res
) {

    res.setHeader(
        "Cache-Control",
        "no-store, private"
    );


    const destino =
        obtenerUrlComercial(req);


    function finalizarCierreSesion() {

        res.clearCookie(

            "autorentcar.sid",

            {

                path: "/",

                httpOnly: true,

                sameSite: "lax",

                secure:
                    process.env.NODE_ENV ===
                    "production"

            }

        );


        return res.redirect(
            303,
            destino
        );

    }


    if (!req.session) {

        return finalizarCierreSesion();

    }


    return req.session.destroy(

        (error) => {

            if (error) {

                console.error(

                    "No fue posible cerrar la sesión:",

                    error.code || error.name

                );


                return res.status(500).send(

                    "No fue posible cerrar la sesión correctamente. Inténtalo nuevamente."

                );

            }


            return finalizarCierreSesion();

        }

    );

}


module.exports = {
    mostrarLogin,
    procesarLogin,
    cerrarSesion,
    usuarioPuedeAccederDesdeDominio
};