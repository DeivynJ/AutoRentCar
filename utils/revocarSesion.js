/* =========================================================
   AVYNEXO - REVOCACIÓN SEGURA DE SESIONES
========================================================= */

function revocarSesion(
    req,
    res,
    mensaje = "Tu sesión ya no se encuentra autorizada."
) {

    const limpiarCookie = () => {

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

    };


    if (!req.session) {

        limpiarCookie();

        return res
            .status(403)
            .send(mensaje);

    }


    return req.session.destroy(
        (error) => {

            limpiarCookie();


            if (error) {

                console.error(
                    "Error revocando sesión:",
                    error.code || error.name
                );

                return res
                    .status(500)
                    .send(
                        "No fue posible invalidar la sesión correctamente."
                    );

            }


            return res
                .status(403)
                .send(mensaje);

        }
    );

}


module.exports = {
    revocarSesion
};