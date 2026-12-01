const bcrypt = require("bcrypt");

const {
    pool
} = require("../config/database");

const {
    emitirTransferencia
} = require("../services/transferenciaLoginAgenciaService");

const MENSAJE_LOGIN_INVALIDO =
    "No fue posible iniciar sesión con las credenciales proporcionadas.";

const HASH_PASSWORD_FICTICIO =
    bcrypt.hashSync(
        "AUTORENTCAR_COMPARACION_SEGURA_NO_USAR",
        12
    );

function renderizarLoginInvalido(
    res
) {

    return res.status(401).render(
        "auth/login",
        {
            titulo:
                "Iniciar sesión",

            error:
                MENSAJE_LOGIN_INVALIDO
        }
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


async function mostrarLogin(
    req,
    res
) {

       if (req.session?.usuario) {

    const sesionAntiguaEnPlataforma =
        req.contextoDominio?.tipo === "plataforma" &&
        req.session.usuario.rolCodigo !== "superadmin";

    if (!sesionAntiguaEnPlataforma) {

        if (
            !usuarioPuedeAccederDesdeDominio(
                req.session.usuario,
                req.contextoDominio
            )
        ) {
            return res.status(403).send(
                "Esta sesión no corresponde al dominio solicitado."
            );
        }

        return res.redirect(
            obtenerRutaInicioUsuario(
                req.session.usuario
            )
        );
    }

    /*
     * Una sesión antigua de agencia en
     * avynexo.com debe mostrar el login.
     *
     * El POST /login realizará la
     * transferencia al subdominio correcto.
     */

}

    const aviso =
    String(
        req.query.aviso ||
        ""
    ).trim();


let mensajeLogin =
    null;


if (
    aviso ===
    "suscripcion_vencida"
) {

    mensajeLogin =
        "La suscripción de tu agencia ha vencido. Comunícate con el administrador de la plataforma para renovar el servicio.";

}


return res.render(
    "auth/login",
    {
        titulo:
            "Iniciar sesión",

        error:
            mensajeLogin
    }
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
        return res.status(400).render(
            "auth/login",
            {
                titulo: "Iniciar sesión",
                error:
                    "Completa el correo y la contraseña."
            }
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
        `,
        [usuario.id]
    );


    return renderizarLoginInvalido(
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
            await conexion.query(
                `
                UPDATE usuarios
                SET
                    ultimo_acceso = NOW(),
                    intentos_fallidos = 0,
                    bloqueado_hasta = NULL
                WHERE id = ?
                `,
                [usuario.id]
            );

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


                await new Promise((resolve, reject) => {

            req.session.regenerate((error) => {

                if (error) {
                    return reject(error);
                }

                resolve();

            });

        });



       req.session.usuario = {

    id:
        usuario.id,

    versionAutenticacion:
        Number(usuario.version_autenticacion),

    agenciaId:
        usuario.agencia_id,

    nombre:
        usuario.nombre,

    apellido:
        usuario.apellido,

    correo:
        usuario.correo,

    foto_perfil:
        usuario.foto_perfil ||
        null,

    rolId:
        usuario.rol_id,

    rolNombre:
        usuario.rol_nombre,

    rolCodigo:
        usuario.rol_codigo,

    rolNivel:
        usuario.rol_nivel

};

        await conexion.query(
            `
            UPDATE usuarios
SET
    ultimo_acceso = NOW(),
    intentos_fallidos = 0,
    bloqueado_hasta = NULL
WHERE id = ?
            `,
            [usuario.id]
        );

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

        return res.status(500).render(
            "auth/login",
            {
                titulo: "Iniciar sesión",
                error:
                    "Ocurrió un error al iniciar sesión."
            }
        );
    } finally {
        if (conexion) {
            conexion.release();
        }
    }
}

function cerrarSesion(
    req,
    res
) {

    const rutaActual =
        obtenerRutaInicioUsuario(
            req.session?.usuario
        );


    req.session.destroy(
        (error) => {

            if (error) {

                console.error(
                    "No fue posible cerrar la sesión:",
                    error
                );


                return res.redirect(
                    rutaActual
                );

            }


            res.clearCookie(
                "autorentcar.sid"
            );


            return res.redirect(
                "/login"
            );

        }
    );
}

module.exports = {
    mostrarLogin,
    procesarLogin,
    cerrarSesion,
    usuarioPuedeAccederDesdeDominio
};