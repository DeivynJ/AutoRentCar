
"use strict";

(function iniciarTransferencia() {

    const estado = document.getElementById(
        "transferencia-estado"
    );

    const volver = document.getElementById(
        "transferencia-volver"
    );

    function mostrarError(mensaje) {
        estado.textContent = mensaje;
        volver.hidden = false;
    }

    /*
     * Leer el código desde el fragmento de URL.
     *
     * Formato esperado:
     * /transferencia-login#token=CODIGO
     */
    const fragmento = window.location.hash;

    /*
     * Eliminar inmediatamente el fragmento
     * del historial y de la barra de direcciones.
     */
    try {
        window.history.replaceState(
            null,
            "",
            window.location.pathname
        );
    } catch (_) {
        mostrarError(
            "No fue posible completar el acceso seguro."
        );
        return;
    }

    const coincidencia =
        /^#token=([a-f0-9]{64})$/.exec(fragmento);

    if (!coincidencia) {
        mostrarError(
            "El enlace de acceso es inválido o está incompleto."
        );
        return;
    }

    const token = coincidencia[1];

    async function completar() {

        try {
            const respuesta = await fetch(
                "/transferencia-login",
                {
                    method: "POST",

                    credentials: "same-origin",

                    redirect: "error",

                    cache: "no-store",

                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },

                    body: JSON.stringify({
                        token
                    })
                }
            );

            if (!respuesta.ok) {
                throw new Error(
                    "Transferencia rechazada."
                );
            }

            const resultado = await respuesta.json();

            if (
                resultado?.ok !== true ||
                resultado.destino !== "/panel"
            ) {
                throw new Error(
                    "Respuesta de autenticación inválida."
                );
            }

            estado.textContent =
                "Acceso verificado. Abriendo tu panel...";

            window.location.replace("/panel");

        } catch (_) {
            mostrarError(
                "No fue posible completar el acceso. " +
                "El código puede haber vencido o ya fue utilizado. " +
                "Inicia sesión nuevamente."
            );
        }
    }

    completar();

})();
