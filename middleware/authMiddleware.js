const {
    pool
} = require(
    "../config/database"
);

const {
    revocarSesion
} = require(
    "../utils/revocarSesion"
);

function requerirAutenticacion(
    req,
    res,
    next
) {
    if (!req.session?.usuario) {
        return res.redirect("/login");
    }

    next();
}

async function requerirSuperadmin(
    req,
    res,
    next
) {

    const usuarioSesion =
        req.session?.usuario;


    if (!usuarioSesion) {

        return res.redirect(
            "/login"
        );

    }


    if (
        usuarioSesion.rolCodigo !==
        "superadmin"
    ) {

        return res.status(403).send(
            "Acceso no autorizado."
        );

    }


    try {

        const usuarios =
            await pool.query(
                `
                SELECT
    u.id,
    u.estado,
    u.version_autenticacion,

    r.codigo AS rol_codigo,
    r.activo AS rol_activo

                FROM usuarios u

                INNER JOIN roles r
                    ON r.id = u.rol_id

                WHERE u.id = ?

                LIMIT 1
                `,
                [
                    usuarioSesion.id
                ]
            );


        const usuario =
            usuarios[0];


        if (
    !usuario ||
    usuario.estado !== "activo" ||
    usuario.rol_codigo !== "superadmin" ||
    Number(usuario.rol_activo) !== 1
) {

    return revocarSesion(
        req,
        res,
        "Tus permisos administrativos ya no se encuentran activos."
    );

}/* =================================================
   VALIDAR VERSION DE AUTENTICACION
================================================= */

const versionSesion =
    Number(
        usuarioSesion.versionAutenticacion
    );

const versionActual =
    Number(
        usuario.version_autenticacion
    );


if (
    !Number.isSafeInteger(versionSesion) ||
    versionSesion <= 0 ||
    !Number.isSafeInteger(versionActual) ||
    versionActual <= 0 ||
    versionSesion !== versionActual
) {

    return revocarSesion(
        req,
        res,
        "Tu sesión administrativa ha sido invalidada por seguridad. Debes iniciar sesión nuevamente."
    );

}

    } catch (error) {

        console.error(
            "Error validando permisos del superadministrador:",
            error.code || error.name
        );


        return res.status(500).send(
            "No fue posible validar los permisos de acceso."
        );

    }


    return next();

}

/* =========================================================
   REQUERIR USUARIO DE AGENCIA
========================================================= */

function requerirUsuarioAgencia(
    req,
    res,
    next
) {

    const usuario =
        req.session?.usuario;


    if (!usuario) {

        return res.redirect(
            "/login"
        );

    }


    /*
     * El SuperAdministrador utiliza
     * exclusivamente su panel global.
     */

    if (
        usuario.rolCodigo ===
        "superadmin"
    ) {

        return res.redirect(
            "/admin"
        );

    }


    /*
     * Todo usuario operativo debe
     * pertenecer a una agencia.
     */

    if (
        !usuario.agenciaId ||
        Number(usuario.agenciaId) <= 0
    ) {

        return res.status(403).send(
            "Tu usuario no está asociado a una agencia."
        );

    }


    next();
}

module.exports = {
    requerirAutenticacion,
    requerirSuperadmin,
    requerirUsuarioAgencia
};