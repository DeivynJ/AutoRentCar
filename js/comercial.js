
/* =========================================================
   AVYNEXO - INTERACCIONES DE LA PÁGINA COMERCIAL
========================================================= */

"use strict";


document.addEventListener("DOMContentLoaded", () => {

    inicializarNavegacionComercial();

    inicializarAnimacionesComerciales();

    inicializarLoginModalComercial();

    inicializarMenuMovilComercial();

});


/* =========================================================
   NAVEGACIÓN COMERCIAL DINÁMICA
========================================================= */

function inicializarNavegacionComercial() {

    const header =
        document.querySelector(
            ".comercial-header"
        );


    const enlaces =
        Array.from(
            document.querySelectorAll(
                '.comercial-menu a[href^="#"]'
            )
        );


    const secciones =
        enlaces.map((enlace) => {

            const id =
                enlace.getAttribute("href").slice(1);

            return {
                id,
                enlace,
                elemento:
                    document.getElementById(id)
            };

        }).filter(
            (seccion) => seccion.elemento
        );


    if (!secciones.length) {
        return;
    }


    let seccionActiva = null;

    let actualizacionPendiente = false;


    /* -----------------------------------------------------
       ACTUALIZAR INDICADOR DEL MENÚ
    ----------------------------------------------------- */

    function activarSeccion(id) {

        if (seccionActiva === id) {
            return;
        }

        seccionActiva = id;


        enlaces.forEach((enlace) => {

            const estaActivo =
                enlace.getAttribute("href") === `#${id}`;

            if (estaActivo) {

                enlace.setAttribute(
                    "aria-current",
                    "location"
                );

            } else {

                enlace.removeAttribute(
                    "aria-current"
                );

            }

        });

    }


    /* -----------------------------------------------------
       DETECTAR LA SECCIÓN VISIBLE
    ----------------------------------------------------- */

    function actualizarNavegacion() {

        actualizacionPendiente = false;


        const posicionHeader =
            header
                ? window.getComputedStyle(header).position
                : "";


        const headerFijo =
            posicionHeader === "sticky" ||
            posicionHeader === "fixed";


        const alturaHeader =
            header && headerFijo
                ? Math.max(
                    0,
                    header.getBoundingClientRect().bottom
                )
                : 0;


        const puntoReferencia =
            alturaHeader + 40;


        const desplazamientoActual =
            window.scrollY;


        const desplazamientoMaximo =
            document.documentElement.scrollHeight -
            window.innerHeight;


        /* INICIO DE LA PÁGINA */

        if (desplazamientoActual <= 2) {

            activarSeccion(
                secciones[0].id
            );

            return;

        }


        /* FINAL DE LA PÁGINA */

        if (

            desplazamientoMaximo > 2 &&

            desplazamientoActual >=
                desplazamientoMaximo - 5

        ) {

            activarSeccion(
                secciones[secciones.length - 1].id
            );

            return;

        }


        /* SECCIÓN ACTUAL */

        let actual =
            secciones[0];


        for (const seccion of secciones) {

            const posicion =
                seccion.elemento.getBoundingClientRect();

            if (posicion.top <= puntoReferencia) {

                actual = seccion;

            }

        }


        activarSeccion(actual.id);

    }


    /* -----------------------------------------------------
       OPTIMIZAR LOS EVENTOS DE DESPLAZAMIENTO
    ----------------------------------------------------- */

    function solicitarActualizacion() {

        if (actualizacionPendiente) {
            return;
        }

        actualizacionPendiente = true;

        window.requestAnimationFrame(
            actualizarNavegacion
        );

    }


    window.addEventListener(
        "scroll",
        solicitarActualizacion,
        { passive: true }
    );


    window.addEventListener(
        "resize",
        solicitarActualizacion
    );


    window.addEventListener(
        "hashchange",
        solicitarActualizacion
    );


    window.addEventListener(
        "load",
        solicitarActualizacion
    );


    window.addEventListener(
        "pageshow",
        solicitarActualizacion
    );


    solicitarActualizacion();

}


/* =========================================================
   ANIMACIONES DURANTE EL DESPLAZAMIENTO
========================================================= */

function inicializarAnimacionesComerciales() {

    const movimientoReducido =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        );


    const elementos =
        document.querySelectorAll([

            ".comercial-section-heading",

            ".comercial-feature",

            ".comercial-features-banner",

            ".comercial-plan",

            ".comercial-contact"

        ].join(","));


    if (

        movimientoReducido.matches ||

        !("IntersectionObserver" in window)

    ) {

        return;

    }


    /* -----------------------------------------------------
       OBSERVADOR DE ELEMENTOS VISIBLES
    ----------------------------------------------------- */

    const observador =
        new IntersectionObserver(

            (entradas, instancia) => {

                entradas.forEach((entrada) => {

                    if (!entrada.isIntersecting) {
                        return;
                    }


                    entrada.target.classList.add(
                        "is-revealed"
                    );


                    /*
                     * Cada elemento se anima una sola vez.
                     */

                    instancia.unobserve(
                        entrada.target
                    );

                });

            },

            {
                root: null,

                rootMargin: "0px 0px -20px 0px",

                threshold: 0.08
            }

        );


    elementos.forEach((elemento) => {

        observador.observe(elemento);

    });


    /* -----------------------------------------------------
       RESPETAR CAMBIOS DE ACCESIBILIDAD
    ----------------------------------------------------- */

    if (
        typeof movimientoReducido.addEventListener ===
        "function"
    ) {

        movimientoReducido.addEventListener(
            "change",
            (evento) => {

                if (evento.matches) {

                    observador.disconnect();

                    elementos.forEach((elemento) => {

                        elemento.classList.remove(
                            "is-revealed"
                        );

                    });

                }

            }
        );

    }

}


/* =========================================================
   AVYNEXO - LOGIN MODAL COMERCIAL
========================================================= */

function inicializarLoginModalComercial() {

    const modal =
        document.getElementById(
            "comercial-login-modal"
        );

    const botonAbrir =
        document.getElementById(
            "comercial-login"
        );

    const botonCerrar =
        document.getElementById(
            "comercial-login-close"
        );

    const formulario =
        document.getElementById(
            "comercial-login-form"
        );

    const campoCorreo =
        document.getElementById(
            "comercial-login-correo"
        );

    const campoPassword =
        document.getElementById(
            "comercial-login-password"
        );

    const botonPassword =
        document.getElementById(
            "comercial-login-toggle-password"
        );

    const botonEnviar =
        document.getElementById(
            "comercial-login-submit"
        );

    const textoBoton =
        document.getElementById(
            "comercial-login-submit-text"
        );

    const iconoBoton =
        document.getElementById(
            "comercial-login-submit-icon"
        );

    const estadoLogin =
        document.getElementById(
            "comercial-login-status"
        );


    /* -----------------------------------------------------
       COMPATIBILIDAD DEL NAVEGADOR
    ----------------------------------------------------- */

    if (

        !modal ||
        !botonAbrir ||
        !botonCerrar ||
        !formulario ||
        !campoCorreo ||
        !campoPassword ||
        !botonPassword ||
        !botonEnviar ||
        !textoBoton ||
        !iconoBoton ||
        !estadoLogin ||

        typeof modal.showModal !== "function"

    ) {

        return;

    }

    botonAbrir.setAttribute(
        "aria-haspopup",
        "dialog"
    );

    botonAbrir.setAttribute(
        "aria-controls",
        modal.id
    );


    let enviando = false;


    /* -----------------------------------------------------
       CONFIGURAR VISIBILIDAD DE CONTRASEÑA
    ----------------------------------------------------- */

    function configurarPasswordVisible(visible) {

        campoPassword.type =
            visible ? "text" : "password";


        botonPassword.setAttribute(

            "aria-label",

            visible
                ? "Ocultar contraseña"
                : "Mostrar contraseña"

        );


        const icono =
            botonPassword.querySelector("i");


        if (icono) {

            icono.className =
                visible

                    ? "fa-regular fa-eye-slash"

                    : "fa-regular fa-eye";

        }

    }


    /* -----------------------------------------------------
       RESTAURAR BOTÓN DE ACCESO
    ----------------------------------------------------- */

    function restaurarEstadoLogin() {

        enviando = false;

        botonEnviar.disabled = false;

        textoBoton.textContent =
            "Iniciar sesión";

        iconoBoton.className =
            "fa-solid fa-arrow-right";

        estadoLogin.textContent = "";

    }


    /* -----------------------------------------------------
       ABRIR LOGIN MODAL
    ----------------------------------------------------- */

    botonAbrir.addEventListener(
        "click",
        (evento) => {

            /*
             * Conservar el comportamiento normal
             * al abrir el enlace en otra pestaña.
             */

            if (

                evento.defaultPrevented ||
                evento.button !== 0 ||
                evento.ctrlKey ||
                evento.metaKey ||
                evento.shiftKey ||
                evento.altKey

            ) {

                return;

            }


            if (modal.open) {

                evento.preventDefault();

                return;

            }


            try {

                modal.showModal();

            } catch {

                /*
                 * Si no puede abrirse el modal,
                 * permitir la navegación hacia /login.
                 */

                return;

            }


            evento.preventDefault();


            document.documentElement.classList.add(
                "comercial-modal-open"
            );


            campoCorreo.focus({
                preventScroll: true
            });

        }
    );


    /* -----------------------------------------------------
       CERRAR MEDIANTE BOTÓN
    ----------------------------------------------------- */

    botonCerrar.addEventListener(
    "click",
    () => {

        if (!enviando) {

            modal.close();

        }

    }
);


modal.addEventListener(
    "cancel",
    (evento) => {

        if (enviando) {

            evento.preventDefault();

        }

    }
);


    /* -----------------------------------------------------
       CERRAR AL PULSAR FUERA DEL PANEL
    ----------------------------------------------------- */

    let pulsacionExterior = false;


    function estaFueraDelModal(evento) {

        const rectangulo =
            modal.getBoundingClientRect();


        return (

            evento.clientX < rectangulo.left ||

            evento.clientX > rectangulo.right ||

            evento.clientY < rectangulo.top ||

            evento.clientY > rectangulo.bottom

        );

    }


    modal.addEventListener(
        "pointerdown",
        (evento) => {

            pulsacionExterior =

                evento.target === modal &&

                estaFueraDelModal(evento);

        }
    );


    modal.addEventListener(
    "click",
    (evento) => {

        if (

            !enviando &&

            pulsacionExterior &&

            evento.target === modal &&

            estaFueraDelModal(evento)

        ) {

            modal.close();

        }

        pulsacionExterior = false;

    }
);


    /* -----------------------------------------------------
   LIMPIAR ESTADO AL CERRAR
----------------------------------------------------- */

modal.addEventListener(
    "close",
    () => {

        document.documentElement.classList.remove(
            "comercial-modal-open"
        );


        configurarPasswordVisible(false);


        if (!enviando) {

            formulario.reset();

            restaurarEstadoLogin();

        }


        /* ---------------------------------------------
           LIMPIAR PARÁMETROS DE ACCESO
        --------------------------------------------- */

        const url =
            new URL(window.location.href);


        if (

            url.searchParams.has("acceso") ||

            url.searchParams.has("aviso")

        ) {

            url.searchParams.delete("acceso");

            url.searchParams.delete("aviso");


            window.history.replaceState(

                window.history.state,

                "",

                url.pathname +
                url.search +
                url.hash

            );

        }


        botonAbrir.focus({
            preventScroll: true
        });

    }
);


    /* -----------------------------------------------------
       MOSTRAR U OCULTAR CONTRASEÑA
    ----------------------------------------------------- */

    botonPassword.addEventListener(
        "click",
        () => {

            configurarPasswordVisible(
                campoPassword.type === "password"
            );

        }
    );


    /* -----------------------------------------------------
       ENVÍO SEGURO DEL FORMULARIO
    ----------------------------------------------------- */

    formulario.addEventListener(
        "submit",
        (evento) => {

            if (enviando) {

                evento.preventDefault();

                return;

            }


            enviando = true;


            configurarPasswordVisible(false);


            botonEnviar.disabled = true;


            textoBoton.textContent =
                "Iniciando sesión...";


            iconoBoton.className =
                "fa-solid fa-car-side";


            estadoLogin.textContent =
                "Procesando tu solicitud de acceso.";


            /*
             * No interceptamos el envío normal.
             *
             * El navegador realizará POST /
             * directamente, utilizando el sistema
             * de autenticación existente.
             *
             * No almacenamos las credenciales.
             * No utilizamos fetch ni AJAX.
             */

        }
    );


    /* -----------------------------------------------------
       RESTAURAR AL REGRESAR CON EL NAVEGADOR
    ----------------------------------------------------- */

    window.addEventListener(
        "pageshow",
        (evento) => {

            restaurarEstadoLogin();

            configurarPasswordVisible(false);


            if (evento.persisted) {

                formulario.reset();

                campoPassword.value = "";


                if (modal.open) {

                    modal.close();

                }


                document.documentElement.classList.remove(
                    "comercial-modal-open"
                );

            }

        }
    );

   
/* -----------------------------------------------------
   APERTURA AUTOMÁTICA DESDE EL SERVIDOR
----------------------------------------------------- */

if (modal.dataset.autoOpen === "true") {

    /*
     * El atributo open mantiene el formulario
     * disponible cuando JavaScript está desactivado.
     */

    modal.removeAttribute("open");

    try {

        modal.showModal();

        document.documentElement.classList.add(
            "comercial-modal-open"
        );

        campoCorreo.focus({
            preventScroll: true
        });

    } catch {

        /*
         * Conservar el acceso si el navegador
         * no consigue activar el modal nativo.
         */

        modal.setAttribute("open", "");

     }

  }
 

}


/* =========================================================
   AVYNEXO - NAVEGACIÓN MÓVIL
========================================================= */

function inicializarMenuMovilComercial() {

    const header =
        document.querySelector(
            ".comercial-header"
        );

    const menu =
        document.getElementById(
            "comercial-menu"
        );

    const boton =
        document.getElementById(
            "comercial-menu-toggle"
        );

    const botonLogin =
        document.getElementById(
            "comercial-login"
        );


    if (!header || !menu || !boton) {

        return;

    }


    const pantallaMovil =
        window.matchMedia(
            "(max-width: 900px)"
        );


    /* -----------------------------------------------------
       CONTROLAR ESTADO DEL MENÚ
    ----------------------------------------------------- */

    function configurarMenu(
        abierto,
        devolverFoco = false
    ) {

        menu.classList.toggle(
            "is-open",
            abierto
        );

        boton.setAttribute(
            "aria-expanded",
            String(abierto)
        );

        boton.setAttribute(

            "aria-label",

            abierto

                ? "Cerrar menú de navegación"

                : "Abrir menú de navegación"

        );


        if (devolverFoco) {

            boton.focus({
                preventScroll: true
            });

        }

    }


    /* -----------------------------------------------------
       ABRIR Y CERRAR
    ----------------------------------------------------- */

    boton.addEventListener(
        "click",
        () => {

            if (!pantallaMovil.matches) {

                return;

            }

            const abierto =
                boton.getAttribute(
                    "aria-expanded"
                ) === "true";


            configurarMenu(!abierto);

        }
    );


    /* -----------------------------------------------------
       CERRAR AL SELECCIONAR UNA SECCIÓN
    ----------------------------------------------------- */

    menu.querySelectorAll('a[href^="#"]')
        .forEach((enlace) => {

            enlace.addEventListener(
                "click",
                (evento) => {

                    if (!pantallaMovil.matches) {

                        return;

                    }

                    configurarMenu(false);


                    /*
                     * Mantener una navegación accesible
                     * para usuarios de teclado.
                     */

                    if (evento.detail === 0) {

                        const id =
                            enlace.getAttribute("href")
                                .slice(1);

                        const seccion =
                            document.getElementById(id);

                        if (seccion) {

                            seccion.setAttribute(
                                "tabindex",
                                "-1"
                            );

                            seccion.focus({
                                preventScroll: true
                            });

                        }

                    }

                }
            );

        });


    /* -----------------------------------------------------
       CERRAR AL PULSAR FUERA DEL ENCABEZADO
    ----------------------------------------------------- */

    document.addEventListener(
        "pointerdown",
        (evento) => {

            if (

                pantallaMovil.matches &&

                menu.classList.contains("is-open") &&

                !header.contains(evento.target)

            ) {

                configurarMenu(false);

            }

        }
    );


    /* -----------------------------------------------------
       CERRAR MEDIANTE ESCAPE
    ----------------------------------------------------- */

    document.addEventListener(
        "keydown",
        (evento) => {

            if (

                evento.key === "Escape" &&

                pantallaMovil.matches &&

                menu.classList.contains("is-open")

            ) {

                evento.preventDefault();

                configurarMenu(false, true);

            }

        }
    );


    /* -----------------------------------------------------
       CERRAR ANTES DE ABRIR EL LOGIN
    ----------------------------------------------------- */

    if (botonLogin) {

        botonLogin.addEventListener(
            "click",
            () => {

                configurarMenu(false);

            }
        );

    }


    /* -----------------------------------------------------
       CAMBIOS DE RESOLUCIÓN
    ----------------------------------------------------- */

    function actualizarResolucion() {

        const focoDentroDelMenu =
            menu.contains(
                document.activeElement
            );

        const focoEnBoton =
            document.activeElement === boton;


        boton.hidden =
            !pantallaMovil.matches;


        configurarMenu(false);


        if (
            pantallaMovil.matches &&
            focoDentroDelMenu
        ) {

            boton.focus({
                preventScroll: true
            });

        } else if (
            !pantallaMovil.matches &&
            focoEnBoton
        ) {

            const enlace =
                menu.querySelector(
                    '[aria-current="location"]'
                ) ||
                menu.querySelector("a");


            if (enlace) {

                enlace.focus({
                    preventScroll: true
                });

            }

        }

    }


    if (
        typeof pantallaMovil.addEventListener ===
        "function"
    ) {

        pantallaMovil.addEventListener(
            "change",
            actualizarResolucion
        );

    } else {

        pantallaMovil.addListener(
            actualizarResolucion
        );

    }


    /* ACTIVAR LA NAVEGACIÓN MEJORADA */

    header.classList.add(
        "has-mobile-menu"
    );

    actualizarResolucion();

}

