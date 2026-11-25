/* =========================================================
   AUTORENTCAR - SISTEMA DE RESERVACIONES
========================================================= */

let vehiculoReserva = null;
let descuentoReserva = 0;
let codigoPromocionalReserva = null;
let reservacionEnProceso = false;

let cantidadVehiculosReserva = 1;
let cantidadDisponibleReserva = 0;

document.addEventListener("DOMContentLoaded", () => {
    cargarVehiculoReserva();
    cargarBusquedaReserva();
    cargarAdicionalesAgenciaReserva();
    configurarFechasReserva();
    configurarCantidadVehiculos();
    configurarCalculoReserva();
    configurarCodigoPromocional();
    configurarEnvioReservacion();

    actualizarDisponibilidadReserva();
    actualizarResumenReserva();
});

/* =========================================================
   CONTEXTO DE AGENCIA
========================================================= */

/* =========================================================
   AVYNEXO - CONTEXTO DE AGENCIA PARA RESERVACIONES

   Prioridad:
   1. Subdominio de la agencia.
   2. Parámetro antiguo ?agencia=.

   La identificación central está en app.js.
========================================================= */

function obtenerSlugAgenciaReserva() {

    return obtenerSlugAgenciaPublica();

}


function obtenerClaveVehiculoSeleccionadoReserva() {

    return `autorentcarVehiculoSeleccionado:${obtenerSlugAgenciaReserva()}`;

}


function obtenerClaveReservacionesReserva() {

    return `autorentcarReservaciones:${obtenerSlugAgenciaReserva()}`;

}


function obtenerClaveUltimaReservacionReserva() {

    return `autorentcarUltimaReservacion:${obtenerSlugAgenciaReserva()}`;

}

/* =========================================================
   ICONO DE SERVICIO ADICIONAL
========================================================= */

function obtenerIconoAdicionalReserva(
    codigo
) {

    const iconos = {

        "seguro-ampliado":
            "fa-shield",

        "gps-adicional":
            "fa-map-location-dot",

        "asiento-infantil":
            "fa-baby"

    };


    return (
        iconos[
            String(
                codigo ||
                ""
            )
                .trim()
                .toLowerCase()
        ] ||
        "fa-circle-plus"
    );

}


/* =========================================================
   CARGAR ADICIONALES DE LA AGENCIA
========================================================= */

async function cargarAdicionalesAgenciaReserva() {

    const contenedor =
        document.querySelector(
            ".opciones-adicionales"
        );


    if (!contenedor) {

        return;

    }


    /*
     * Evitamos mostrar temporalmente precios
     * antiguos escritos en el HTML.
     */
    contenedor.innerHTML =
        `
        <p>
            Cargando servicios adicionales...
        </p>
        `;


    try {

        const slug =
            obtenerSlugAgenciaReserva();


        const respuesta =
            await fetch(
                `/api/agencias/${encodeURIComponent(
                    slug
                )}/catalogo`,
                {

                    method:
                        "GET",

                    headers: {

                        Accept:
                            "application/json"

                    },

                    cache:
                        "no-store"

                }
            );


        const datos =
            await respuesta.json();


        if (
            !respuesta.ok ||
            !datos?.ok
        ) {

            throw new Error(
                datos?.mensaje ||
                "No fue posible consultar la configuración comercial."
            );

        }


        const adicionales =
            Array.isArray(
                datos?.catalogo?.adicionales
            )
                ? datos.catalogo.adicionales
                : [];


        if (
            adicionales.length === 0
        ) {

            contenedor.innerHTML =
                `
                <p>
                    Esta agencia no ofrece servicios adicionales actualmente.
                </p>
                `;


            actualizarResumenReserva();

            return;

        }


        contenedor.innerHTML =
            adicionales
                .map(
                    (adicional) => {

                        const codigo =
                            String(
                                adicional.codigo ||
                                ""
                            )
                                .trim()
                                .toLowerCase();


                        const nombre =
                            String(
                                adicional.nombre ||
                                "Servicio adicional"
                            );


                        const descripcion =
                            String(
                                adicional.descripcion ||
                                ""
                            );


                        const precio =
                            Number(
                                adicional.precioDiario ||
                                0
                            );


                        const icono =
                            obtenerIconoAdicionalReserva(
                                codigo
                            );


                        return `
                            <label class="opcion-adicional">

                                <input
                                    type="checkbox"
                                    id="${escaparReservaHTML(
                                        codigo
                                    )}"
                                    data-precio="${precio}"
                                >

                                <span class="opcion-adicional-icono">

                                    <i
                                        class="fa-solid ${escaparReservaHTML(
                                            icono
                                        )}"
                                    ></i>

                                </span>


                                <span class="opcion-adicional-texto">

                                    <strong>
                                        ${escaparReservaHTML(
                                            nombre
                                        )}
                                    </strong>

                                    <small>
                                        ${escaparReservaHTML(
                                            descripcion
                                        )}
                                    </small>

                                </span>


                                <span class="opcion-adicional-precio">

                                    US$${precio.toFixed(
                                        2
                                    )}/día

                                </span>

                            </label>
                        `;

                    }
                )
                .join("");


        /*
         * Los inputs acaban de ser creados.
         * Conectamos nuevamente sus eventos
         * al resumen de la reservación.
         */
        configurarCalculoReserva();


        actualizarResumenReserva();


    } catch (error) {

        console.error(
            "No fue posible cargar los servicios adicionales de la agencia:",
            error
        );


        contenedor.innerHTML =
            `
            <p>
                No fue posible cargar los servicios adicionales en este momento.
            </p>
            `;


        actualizarResumenReserva();

    }

}

/* =========================================================
   API DE DISPONIBILIDAD
========================================================= */

async function consultarDisponibilidadServidorReserva() {

    if (!vehiculoReserva) {

        throw new Error(
            "No hay un modelo seleccionado para consultar disponibilidad."
        );

    }


    const slug =
        obtenerSlugAgenciaReserva();


    const modeloId =
        Number(
            vehiculoReserva.id
        );


    const cantidad =
        obtenerCantidadVehiculosSeleccionada();


    const fechaRecogida =
        obtenerValorCampo(
            "reserva-fecha-recogida"
        );


    const horaRecogida =
        obtenerValorCampo(
            "reserva-hora-recogida"
        );


    const fechaEntrega =
        obtenerValorCampo(
            "reserva-fecha-entrega"
        );


    const horaEntrega =
        obtenerValorCampo(
            "reserva-hora-entrega"
        );


    if (
        !Number.isInteger(modeloId) ||
        modeloId < 1
    ) {

        throw new Error(
            "El modelo seleccionado no tiene un identificador válido."
        );

    }


    const parametros =
        new URLSearchParams({

            modeloId:
                String(
                    modeloId
                ),

            cantidad:
                String(
                    cantidad
                ),

            fechaRecogida,

            horaRecogida,

            fechaEntrega,

            horaEntrega

        });


    const respuesta =
        await fetch(
            `/api/agencias/${encodeURIComponent(
                slug
            )}/disponibilidad?${parametros.toString()}`,
            {
                method:
                    "GET",

                headers: {
                    Accept:
                        "application/json"
                }
            }
        );


    const datos =
        await respuesta
            .json()
            .catch(
                () => null
            );


    if (
        !respuesta.ok ||
        !datos ||
        datos.ok !== true
    ) {

        throw new Error(
            datos?.mensaje ||
            "No fue posible consultar la disponibilidad."
        );

    }


    const cantidadDisponible =
        Number(
            datos.cantidadDisponible
        );


    if (
        !Number.isInteger(
            cantidadDisponible
        ) ||
        cantidadDisponible < 0
    ) {

        throw new Error(
            "El servidor devolvió una disponibilidad no válida."
        );

    }


    return datos;

}

async function actualizarDisponibilidadServidorReserva() {

    if (!vehiculoReserva) {
        cantidadDisponibleReserva = 0;

        mostrarEstadoDisponibilidadReserva();
        actualizarControlesCantidad();
        actualizarResumenReserva();

        return;
    }

    const fechaRecogida =
        obtenerValorCampo(
            "reserva-fecha-recogida"
        );

    const horaRecogida =
        obtenerValorCampo(
            "reserva-hora-recogida"
        );

    const fechaEntrega =
        obtenerValorCampo(
            "reserva-fecha-entrega"
        );

    const horaEntrega =
        obtenerValorCampo(
            "reserva-hora-entrega"
        );

    if (
        !fechaRecogida ||
        !horaRecogida ||
        !fechaEntrega ||
        !horaEntrega
    ) {
        return;
    }

    try {

        const datos =
            await consultarDisponibilidadServidorReserva();

        cantidadDisponibleReserva =
            Number(
                datos.cantidadDisponible
            );

        const cantidadSeleccionada =
            obtenerCantidadVehiculosSeleccionada();

        if (
            cantidadDisponibleReserva > 0 &&
            cantidadSeleccionada >
                cantidadDisponibleReserva
        ) {
            cantidadVehiculosReserva =
                cantidadDisponibleReserva;

            const campoCantidad =
                document.getElementById(
                    "reserva-cantidad-vehiculos"
                );

            if (campoCantidad) {
                campoCantidad.value =
                    String(
                        cantidadVehiculosReserva
                    );
            }
        }

        if (cantidadDisponibleReserva < 1) {
            cantidadVehiculosReserva = 1;

            const campoCantidad =
                document.getElementById(
                    "reserva-cantidad-vehiculos"
                );

            if (campoCantidad) {
                campoCantidad.value = "1";
            }
        }

        mostrarEstadoDisponibilidadReserva();
        actualizarControlesCantidad();
        actualizarResumenReserva();

    } catch (error) {

        console.error(
            "No se pudo actualizar la disponibilidad desde el servidor.",
            error
        );

    }

}

/* =========================================================
   DATOS PARA CREAR LA RESERVACIÓN EN EL SERVIDOR

   Solo se envían datos introducidos o seleccionados
   por el cliente.

   NO se envían como autoridad:
   - agenciaId
   - precio
   - subtotal
   - descuento
   - total
   - disponibilidad
   - estado
   - origen
   - código de reservación
========================================================= */

function construirDatosReservacionServidor(
    reservacion
) {

    if (
        !reservacion ||
        !vehiculoReserva
    ) {

        return null;

    }


    const adicionales =
        Array.from(
            document.querySelectorAll(
                ".opcion-adicional input:checked"
            )
        )
            .map(
                (opcion) =>
                    String(
                        opcion.id ||
                        ""
                    )
                        .trim()
                        .toLowerCase()
            )
            .filter(Boolean);


    return {

        modeloId:
            Number(
                vehiculoReserva.id
            ),


        cantidad:
            Number(
                reservacion
                    .cantidadVehiculos
            ),


        lugarRecogida:
            reservacion
                .lugarRecogida,


        lugarEntrega:
            reservacion
                .lugarEntrega,


        fechaRecogida:
            reservacion
                .fechaRecogida,


        horaRecogida:
            reservacion
                .horaRecogida,


        fechaEntrega:
            reservacion
                .fechaEntrega,


        horaEntrega:
            reservacion
                .horaEntrega,


        cliente: {

            nombre:
                reservacion
                    .cliente
                    .nombre,

            documento:
                reservacion
                    .cliente
                    .documento,

            correo:
                reservacion
                    .cliente
                    .correo,

            telefono:
                reservacion
                    .cliente
                    .telefono,

            edad:
                Number(
                    reservacion
                        .cliente
                        .edad
                ),

            licencia:
                reservacion
                    .cliente
                    .licencia

        },


        adicionales,


        codigoPromocional:
            reservacion
                .codigoPromocional ||
            "",


        comentarios:
            reservacion
                .comentarios ||
            ""

    };

}


/* =========================================================
   CREAR RESERVACIÓN REAL EN MARIADB
========================================================= */

async function crearReservacionServidorReserva(
    reservacion
) {

    const datosEnvio =
        construirDatosReservacionServidor(
            reservacion
        );


    if (!datosEnvio) {

        throw new Error(
            "No fue posible preparar los datos de la reservación."
        );

    }


    const slug =
        obtenerSlugAgenciaReserva();


    const respuesta =
        await fetch(
            `/api/agencias/${encodeURIComponent(
                slug
            )}/reservaciones`,
            {

                method:
                    "POST",


                headers: {

                    Accept:
                        "application/json",

                    "Content-Type":
                        "application/json"

                },


                body:
                    JSON.stringify(
                        datosEnvio
                    )

            }
        );


    const datos =
        await respuesta
            .json()
            .catch(
                () => null
            );


    if (
        !respuesta.ok ||
        !datos ||
        datos.ok !== true
    ) {

        const error =
            new Error(
                datos?.mensaje ||
                "No fue posible crear la reservación."
            );


        error.codigo =
            datos?.codigo ||
            "ERROR_RESERVACION";


        if (
            datos?.cantidadDisponible !==
            undefined
        ) {

            error.cantidadDisponible =
                Number(
                    datos
                        .cantidadDisponible
                );

        }


        throw error;

    }


    if (
        !datos.reservacion ||
        !datos.reservacion.id ||
        !datos.reservacion.codigo
    ) {

        throw new Error(
            "El servidor no devolvió una reservación válida."
        );

    }


    return datos.reservacion;

}

/* =========================================================
   SINCRONIZAR RESERVACIÓN LOCAL CON MARIADB

   Conserva la estructura que actualmente utilizan
   confirmacion.js y mis-reservas.js, pero reemplaza
   los valores importantes por los calculados y
   devueltos por el backend.
========================================================= */

function aplicarReservacionServidorEnLocal(
    reservacionLocal,
    reservacionServidor
) {

    if (
        !reservacionLocal ||
        !reservacionServidor
    ) {

        throw new Error(
            "No fue posible sincronizar la reservación creada."
        );

    }


    const precioDiario =
        Number(
            reservacionServidor
                .precioDiario
        );


    const subtotal =
        Number(
            reservacionServidor
                .subtotal
        );


    const costoAdicionales =
        Number(
            reservacionServidor
                .costoAdicionales
        );


    const descuento =
        Number(
            reservacionServidor
                .descuento
        );


    const total =
        Number(
            reservacionServidor
                .total
        );


    /* -----------------------------------------------------
       IDENTIFICACIÓN REAL DE MARIADB
    ----------------------------------------------------- */

    reservacionLocal.id =
        Number(
            reservacionServidor.id
        );


    reservacionLocal.codigo =
        String(
            reservacionServidor.codigo
        );


    /* -----------------------------------------------------
       ESTADO

       Conservamos el texto amigable para las pantallas
       actuales y guardamos también el estado real del
       backend para la migración posterior.
    ----------------------------------------------------- */

    reservacionLocal.estadoServidor =
        reservacionServidor.estado ||
        "pendiente";


    reservacionLocal.estado =
        reservacionServidor.estado ===
            "pendiente"
            ? "Pendiente de confirmación"
            : reservacionServidor.estado;


    /* -----------------------------------------------------
       AGENCIA

       Conservamos agencia.id del objeto público actual,
       pero slug y nombre se toman de la respuesta validada.
    ----------------------------------------------------- */

    reservacionLocal.agencia = {

        ...reservacionLocal.agencia,

        nombre:
            reservacionServidor
                .agencia
                ?.nombre ||
            reservacionLocal
                .agencia
                ?.nombre ||
            "",

        slug:
            reservacionServidor
                .agencia
                ?.slug ||
            reservacionLocal
                .agencia
                ?.slug ||
            obtenerSlugAgenciaReserva()

    };


    /* -----------------------------------------------------
       MODELO / VEHÍCULO PÚBLICO

       Se conserva imagen, categoría y demás información
       pública que ya utiliza el frontend.
    ----------------------------------------------------- */

    reservacionLocal.vehiculo = {

        ...reservacionLocal.vehiculo,

        id:
            Number(
                reservacionServidor
                    .modelo
                    ?.id ||
                reservacionLocal
                    .vehiculo
                    ?.id
            ),

        nombre:
            reservacionServidor
                .modelo
                ?.nombre ||
            reservacionLocal
                .vehiculo
                ?.nombre ||
            "",

        marca:
            reservacionServidor
                .modelo
                ?.marca ||
            reservacionLocal
                .vehiculo
                ?.marca ||
            "",

        precio:
            precioDiario

    };


    /* -----------------------------------------------------
       CANTIDAD Y PERÍODO
    ----------------------------------------------------- */

    reservacionLocal.cantidadVehiculos =
        Number(
            reservacionServidor
                .cantidadVehiculos
        );


    reservacionLocal.fechaRecogida =
        reservacionServidor
            .periodo
            ?.fechaRecogida ||
        reservacionLocal
            .fechaRecogida;


    reservacionLocal.horaRecogida =
        reservacionServidor
            .periodo
            ?.horaRecogida ||
        reservacionLocal
            .horaRecogida;


    reservacionLocal.fechaEntrega =
        reservacionServidor
            .periodo
            ?.fechaEntrega ||
        reservacionLocal
            .fechaEntrega;


    reservacionLocal.horaEntrega =
        reservacionServidor
            .periodo
            ?.horaEntrega ||
        reservacionLocal
            .horaEntrega;


    /* -----------------------------------------------------
       LUGARES
    ----------------------------------------------------- */

    reservacionLocal.lugarRecogida =
        reservacionServidor
            .lugarRecogida ||
        reservacionLocal
            .lugarRecogida;


    reservacionLocal.lugarEntrega =
        reservacionServidor
            .lugarEntrega ||
        reservacionLocal
            .lugarEntrega;


    /* -----------------------------------------------------
       CLIENTE

       El endpoint público no devuelve documento ni
       licencia. Se mantienen los que el cliente escribió
       para las pantallas locales actuales.
    ----------------------------------------------------- */

    reservacionLocal.cliente = {

        ...reservacionLocal.cliente,

        nombre:
            reservacionServidor
                .cliente
                ?.nombre ||
            reservacionLocal
                .cliente
                ?.nombre ||
            "",

        correo:
            reservacionServidor
                .cliente
                ?.correo ||
            reservacionLocal
                .cliente
                ?.correo ||
            "",

        telefono:
            reservacionServidor
                .cliente
                ?.telefono ||
            reservacionLocal
                .cliente
                ?.telefono ||
            ""

    };


    /* -----------------------------------------------------
       ADICIONALES

       Aquí ya usamos precio y costo calculados
       por el backend.
    ----------------------------------------------------- */

    reservacionLocal.adicionales =
        Array.isArray(
            reservacionServidor
                .adicionales
        )
            ? reservacionServidor
                .adicionales
                .map(
                    (adicional) => ({

                        codigo:
                            adicional.codigo,

                        nombre:
                            adicional.nombre,

                        precioDiario:
                            Number(
                                adicional
                                    .precioDiario
                            ),

                        aplicaPorVehiculo:
                            true,

                        cantidadVehiculos:
                            Number(
                                adicional
                                    .cantidadVehiculos
                            ),

                        dias:
                            Number(
                                adicional.dias
                            ),

                        costoTotal:
                            Number(
                                adicional
                                    .costoTotal
                            )

                    })
                )
            : [];


    /* -----------------------------------------------------
       IMPORTES REALES
    ----------------------------------------------------- */

    reservacionLocal.codigoPromocional =
        reservacionServidor
            .codigoPromocional ||
        null;


    reservacionLocal.dias =
        Number(
            reservacionServidor.dias
        );


    reservacionLocal.precioDiario =
        precioDiario;


    reservacionLocal.subtotal =
        subtotal;


    reservacionLocal.costoAdicionales =
        costoAdicionales;


    reservacionLocal.descuento =
        descuento;


    reservacionLocal.total =
        total;


    reservacionLocal.porcentajeDescuento =
        subtotal > 0
            ? (
                descuento /
                subtotal
            ) * 100
            : 0;


    return reservacionLocal;

}

/* =========================================================
   CARGAR VEHÍCULO SELECCIONADO
========================================================= */

function cargarVehiculoReserva() {
    const guardado = localStorage.getItem(
    obtenerClaveVehiculoSeleccionadoReserva()
);

    if (!guardado) {
        vehiculoReserva = null;
        cantidadDisponibleReserva = 0;

        actualizarDisponibilidadReserva();
        actualizarResumenReserva();

        return;
    }

    try {
        vehiculoReserva = JSON.parse(guardado);
    } catch (error) {
        vehiculoReserva = null;

        localStorage.removeItem(
    obtenerClaveVehiculoSeleccionadoReserva()
);

        console.error(
            "No se pudo cargar el vehículo seleccionado.",
            error
        );
    }

    const slugAgenciaActual =
    obtenerSlugAgenciaReserva();


if (
    vehiculoReserva &&
    vehiculoReserva.agenciaSlug &&
    vehiculoReserva.agenciaSlug !==
        slugAgenciaActual
) {

    console.error(
        "El vehículo seleccionado pertenece a otra agencia."
    );


    localStorage.removeItem(
        obtenerClaveVehiculoSeleccionadoReserva()
    );


    vehiculoReserva = null;
    cantidadDisponibleReserva = 0;

}

    const contenedor = document.getElementById(
        "vehiculo-reserva-seleccionado"
    );

    if (!contenedor || !vehiculoReserva) {
        actualizarDisponibilidadReserva();
        actualizarResumenReserva();

        return;
    }

    const cantidadTotal =
        obtenerCantidadTotalVehiculoReserva();

    contenedor.innerHTML = `
        <img
            src="${escaparReservaHTML(
                vehiculoReserva.imagen || ""
            )}"
            alt="${escaparReservaHTML(
                vehiculoReserva.nombre ||
                "Vehículo seleccionado"
            )}"
            class="vehiculo-reserva-imagen"
        >

        <div class="vehiculo-reserva-datos">

            <span class="subtitulo">
                ${escaparReservaHTML(
                    vehiculoReserva.categoriaTexto ||
                    vehiculoReserva.categoria ||
                    "Sin categoría"
                )}
            </span>

            <h3>
                ${escaparReservaHTML(
                    vehiculoReserva.nombre ||
                    "Vehículo"
                )}
            </h3>

            <p>
                ${escaparReservaHTML(
                    vehiculoReserva.transmision ||
                    "Sin información"
                )}
                ·
                ${Number(
                    vehiculoReserva.pasajeros || 0
                )} pasajeros
                ·
                ${escaparReservaHTML(
                    vehiculoReserva.combustible ||
                    "Sin información"
                )}
            </p>

            <p class="unidades-flota-reserva">
                <i class="fa-solid fa-car-side"></i>

                ${formatearCantidadVehiculos(
                    cantidadTotal
                )} en la flota
            </p>

            <div class="vehiculo-precio">

                <strong>
                    ${formatearMonedaReserva(
                        vehiculoReserva.precio
                    )}
                </strong>

                <span>por vehículo y día</span>

            </div>

        </div>
    `;

    actualizarDisponibilidadReserva();
    actualizarResumenReserva();
}

/* =========================================================
   CARGAR BÚSQUEDA ANTERIOR
========================================================= */

function cargarBusquedaReserva() {
    const guardada = localStorage.getItem(
        "autorentcarBusqueda"
    );

    if (!guardada) {
        return;
    }

    try {
        const busqueda = JSON.parse(guardada);

        asignarValor(
            "reserva-ubicacion",
            busqueda?.lugar
        );

        asignarValor(
            "reserva-entrega-lugar",
            busqueda?.lugar
        );

        asignarValor(
            "reserva-fecha-recogida",
            busqueda?.fechaRecogida
        );

        asignarValor(
            "reserva-fecha-entrega",
            busqueda?.fechaEntrega
        );
    } catch (error) {
        localStorage.removeItem(
            "autorentcarBusqueda"
        );

        console.error(
            "No se pudo cargar la búsqueda anterior.",
            error
        );
    }
}

function asignarValor(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento && valor) {
        elemento.value = valor;
    }
}

function obtenerHoraActualReserva() {

    const ahora =
        new Date();


    return [
        String(
            ahora.getHours()
        ).padStart(
            2,
            "0"
        ),

        String(
            ahora.getMinutes()
        ).padStart(
            2,
            "0"
        )
    ].join(":");

}

/* =========================================================
   FECHAS
========================================================= */

function configurarFechasReserva() {
    const recogida = document.getElementById(
        "reserva-fecha-recogida"
    );

    const entrega = document.getElementById(
        "reserva-fecha-entrega"
    );

    if (!recogida || !entrega) {
        return;
    }

    const hoy = obtenerFechaReserva();
const manana = sumarDiasReserva(
    hoy,
    1
);

recogida.min =
    manana;

if (
    !recogida.value ||
    recogida.value < manana
) {

    recogida.value =
        manana;

}

const fechaMinimaEntrega =
    sumarDiasReserva(
        recogida.value,
        1
    );

entrega.min =
    fechaMinimaEntrega;

    if (
        !entrega.value ||
        entrega.value <= recogida.value
    ) {
        entrega.value = fechaMinimaEntrega;
    }

    recogida.addEventListener("change", () => {
        if (!recogida.value) {
            actualizarDisponibilidadReserva();
            actualizarResumenReserva();

            return;
        }

        const siguiente = sumarDiasReserva(
            recogida.value,
            1
        );

        entrega.min = siguiente;

        if (
            !entrega.value ||
            entrega.value <= recogida.value
        ) {
            entrega.value = siguiente;
        }

        actualizarDisponibilidadReserva();
        actualizarResumenReserva();
    });

        entrega.addEventListener("change", () => {
        actualizarDisponibilidadServidorReserva();
        actualizarResumenReserva();
    });

        const horaRecogida =
        document.getElementById(
            "reserva-hora-recogida"
        );

    if (
    horaRecogida &&
    recogida.value === hoy
) {

    const horaActual =
        obtenerHoraActualReserva();


    horaRecogida.min =
        horaActual;


    if (
        !horaRecogida.value ||
        horaRecogida.value <
            horaActual
    ) {

        horaRecogida.value =
            horaActual;

    }

}

    const horaEntrega =
        document.getElementById(
            "reserva-hora-entrega"
        );

    horaRecogida?.addEventListener(
        "change",
        actualizarDisponibilidadServidorReserva
    );

    horaEntrega?.addEventListener(
        "change",
        actualizarDisponibilidadServidorReserva
    );

    actualizarDisponibilidadServidorReserva();
    actualizarResumenReserva();
}

function obtenerFechaReserva() {
    const fecha = new Date();

    return [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(
            2,
            "0"
        ),
        String(fecha.getDate()).padStart(
            2,
            "0"
        )
    ].join("-");
}

function sumarDiasReserva(fechaTexto, dias) {
    if (!fechaTexto) {
        return "";
    }

    const fecha = new Date(
        `${fechaTexto}T00:00:00`
    );

    if (Number.isNaN(fecha.getTime())) {
        return "";
    }

    fecha.setDate(fecha.getDate() + dias);

    return [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(
            2,
            "0"
        ),
        String(fecha.getDate()).padStart(
            2,
            "0"
        )
    ].join("-");
}

/* =========================================================
   CANTIDAD DE VEHÍCULOS
========================================================= */

function configurarCantidadVehiculos() {
    const campoCantidad = document.getElementById(
        "reserva-cantidad-vehiculos"
    );

    const botonDisminuir = document.getElementById(
        "disminuir-cantidad-vehiculos"
    );

    const botonAumentar = document.getElementById(
        "aumentar-cantidad-vehiculos"
    );

    if (!campoCantidad) {
        return;
    }

    cantidadVehiculosReserva = 1;
    campoCantidad.value = "1";

    botonDisminuir?.addEventListener("click", () => {
        establecerCantidadVehiculos(
            cantidadVehiculosReserva - 1
        );
    });

    botonAumentar?.addEventListener("click", () => {
        establecerCantidadVehiculos(
            cantidadVehiculosReserva + 1
        );
    });

    campoCantidad.addEventListener("input", () => {
        const cantidadIntroducida = Number(
            campoCantidad.value
        );

        if (!Number.isInteger(cantidadIntroducida)) {
            return;
        }

        cantidadVehiculosReserva =
            cantidadIntroducida;

        actualizarControlesCantidad();
        actualizarResumenReserva();
    });

    campoCantidad.addEventListener("change", () => {
        establecerCantidadVehiculos(
            Number(campoCantidad.value)
        );

        validarCampoReserva(campoCantidad);
    });

    actualizarControlesCantidad();
}

function establecerCantidadVehiculos(cantidad) {
    const campoCantidad = document.getElementById(
        "reserva-cantidad-vehiculos"
    );

    if (!campoCantidad) {
        return;
    }

    const limiteSuperior = Math.max(
        1,
        cantidadDisponibleReserva
    );

    let cantidadCorregida = Number(cantidad);

    if (!Number.isInteger(cantidadCorregida)) {
        cantidadCorregida = 1;
    }

    cantidadCorregida = Math.max(
        1,
        Math.min(
            cantidadCorregida,
            limiteSuperior
        )
    );

    cantidadVehiculosReserva =
        cantidadCorregida;

    campoCantidad.value = String(
        cantidadVehiculosReserva
    );

    actualizarControlesCantidad();
    actualizarResumenReserva();
    validarCampoReserva(campoCantidad);
}

function obtenerCantidadVehiculosSeleccionada() {
    const campoCantidad = document.getElementById(
        "reserva-cantidad-vehiculos"
    );

    const cantidad = Number(
        campoCantidad?.value ||
        cantidadVehiculosReserva ||
        1
    );

    if (
        !Number.isInteger(cantidad) ||
        cantidad < 1
    ) {
        return 1;
    }

    return cantidad;
}

function actualizarControlesCantidad() {
    const campoCantidad = document.getElementById(
        "reserva-cantidad-vehiculos"
    );

    const botonDisminuir = document.getElementById(
        "disminuir-cantidad-vehiculos"
    );

    const botonAumentar = document.getElementById(
        "aumentar-cantidad-vehiculos"
    );

    if (!campoCantidad) {
        return;
    }

    const limiteMaximo = Math.max(
        1,
        cantidadDisponibleReserva
    );

    campoCantidad.min = "1";
    campoCantidad.max = String(limiteMaximo);

    botonDisminuir?.toggleAttribute(
        "disabled",
        cantidadVehiculosReserva <= 1
    );

    botonAumentar?.toggleAttribute(
        "disabled",
        cantidadDisponibleReserva < 1 ||
        cantidadVehiculosReserva >=
            cantidadDisponibleReserva
    );

    campoCantidad.disabled =
        !vehiculoReserva ||
        cantidadDisponibleReserva < 1;
}

/* =========================================================
   DISPONIBILIDAD POR CANTIDAD
========================================================= */

function actualizarDisponibilidadReserva() {
    cantidadDisponibleReserva =
        calcularCantidadDisponibleReserva();

    const cantidadSeleccionada =
        obtenerCantidadVehiculosSeleccionada();

    if (
        cantidadDisponibleReserva > 0 &&
        cantidadSeleccionada >
            cantidadDisponibleReserva
    ) {
        cantidadVehiculosReserva =
            cantidadDisponibleReserva;

        const campoCantidad =
            document.getElementById(
                "reserva-cantidad-vehiculos"
            );

        if (campoCantidad) {
            campoCantidad.value = String(
                cantidadVehiculosReserva
            );
        }
    }

    if (cantidadDisponibleReserva < 1) {
        cantidadVehiculosReserva = 1;

        const campoCantidad =
            document.getElementById(
                "reserva-cantidad-vehiculos"
            );

        if (campoCantidad) {
            campoCantidad.value = "1";
        }
    }

    mostrarEstadoDisponibilidadReserva();
    actualizarControlesCantidad();
    actualizarResumenReserva();
}

function calcularCantidadDisponibleReserva() {
    if (!vehiculoReserva) {
        return 0;
    }

    const cantidadTotal =
        obtenerCantidadTotalVehiculoReserva();

    const fechaRecogida = obtenerValorCampo(
        "reserva-fecha-recogida"
    );

    const fechaEntrega = obtenerValorCampo(
        "reserva-fecha-entrega"
    );

    if (
        !fechaRecogida ||
        !fechaEntrega ||
        fechaEntrega <= fechaRecogida
    ) {
        return cantidadTotal;
    }

    const cantidadOcupada =
        calcularCantidadOcupadaReserva(
            fechaRecogida,
            fechaEntrega
        );

    return Math.max(
        0,
        cantidadTotal - cantidadOcupada
    );
}

function calcularCantidadOcupadaReserva(
    fechaRecogida,
    fechaEntrega
) {
    const reservaciones =
        obtenerReservacionesGuardadas();

    return reservaciones.reduce(
        (totalOcupado, reservacion) => {
            if (
                !esReservacionActiva(
                    reservacion
                )
            ) {
                return totalOcupado;
            }

            const mismoVehiculo =
                obtenerIdentificadorVehiculo(
                    reservacion.vehiculo
                ) ===
                obtenerIdentificadorVehiculo(
                    vehiculoReserva
                );

            if (!mismoVehiculo) {
                return totalOcupado;
            }

            const seCruzan =
                fechasReservacionSeCruzan(
                    fechaRecogida,
                    fechaEntrega,
                    reservacion.fechaRecogida,
                    reservacion.fechaEntrega
                );

            if (!seCruzan) {
                return totalOcupado;
            }

            const cantidadReservada =
                obtenerCantidadReservadaExistente(
                    reservacion
                );

            return (
                totalOcupado +
                cantidadReservada
            );
        },
        0
    );
}

function obtenerCantidadReservadaExistente(
    reservacion
) {
    const cantidad = Number(
        reservacion?.cantidadVehiculos
    );

    /*
     * Las reservaciones creadas antes de esta
     * actualización cuentan como una unidad.
     */
    if (
        !Number.isInteger(cantidad) ||
        cantidad < 1
    ) {
        return 1;
    }

    return cantidad;
}

function esReservacionActiva(reservacion) {
    const estado = normalizarEstadoReserva(
        reservacion?.estado
    );

    const estadosInactivos = [
        "cancelada",
        "cancelado",
        "finalizada",
        "finalizado",
        "completada",
        "completado",
        "rechazada",
        "rechazado"
    ];

    return !estadosInactivos.includes(
        estado
    );
}

function mostrarEstadoDisponibilidadReserva() {
    const contenedor = document.getElementById(
        "estado-disponibilidad-reserva"
    );

    const titulo = document.getElementById(
        "disponibilidad-unidades-reserva"
    );

    const mensaje = document.getElementById(
        "mensaje-disponibilidad-reserva"
    );

    if (!contenedor || !titulo || !mensaje) {
        return;
    }

    contenedor.classList.remove(
        "disponible",
        "agotado"
    );

    const icono = contenedor.querySelector("i");

    if (!vehiculoReserva) {
        titulo.textContent =
            "Selecciona un vehículo para continuar.";

        mensaje.textContent =
            "Regresa al catálogo y elige el modelo de tu preferencia.";

        cambiarIconoDisponibilidad(
            icono,
            "fa-circle-info"
        );

        return;
    }

    const fechaRecogida = obtenerValorCampo(
        "reserva-fecha-recogida"
    );

    const fechaEntrega = obtenerValorCampo(
        "reserva-fecha-entrega"
    );

    if (
        !fechaRecogida ||
        !fechaEntrega ||
        fechaEntrega <= fechaRecogida
    ) {
        const cantidadTotal =
            obtenerCantidadTotalVehiculoReserva();

        titulo.textContent =
            `${formatearCantidadVehiculos(
                cantidadTotal
            )} en la flota`;

        mensaje.textContent =
            "Selecciona fechas válidas para comprobar la disponibilidad exacta.";

        cambiarIconoDisponibilidad(
            icono,
            "fa-circle-info"
        );

        return;
    }

    if (cantidadDisponibleReserva < 1) {
        contenedor.classList.add(
            "agotado"
        );

        titulo.textContent =
            "No hay unidades disponibles para estas fechas.";

        mensaje.textContent =
            "Selecciona otro periodo o elige otro modelo del catálogo.";

        cambiarIconoDisponibilidad(
            icono,
            "fa-circle-xmark"
        );

        return;
    }

    contenedor.classList.add(
        "disponible"
    );

    titulo.textContent =
        `${formatearCantidadVehiculos(
            cantidadDisponibleReserva
        )} disponibles`;

    mensaje.textContent =
        cantidadDisponibleReserva === 1
            ? "Puedes solicitar la única unidad disponible para este periodo."
            : `Puedes solicitar entre 1 y ${cantidadDisponibleReserva} vehículos para este periodo.`;

    cambiarIconoDisponibilidad(
        icono,
        "fa-circle-check"
    );
}

function cambiarIconoDisponibilidad(
    icono,
    claseNueva
) {
    if (!icono) {
        return;
    }

    icono.className =
        `fa-solid ${claseNueva}`;
}

function obtenerCantidadTotalVehiculoReserva() {
    const cantidad = Number(
        vehiculoReserva?.cantidadTotal
    );

    /*
     * Compatibilidad con vehículos guardados
     * antes de incorporar cantidadTotal.
     */
    if (
        !Number.isInteger(cantidad) ||
        cantidad < 1
    ) {
        return 1;
    }

    return cantidad;
}

/* =========================================================
   CÁLCULO DEL ALQUILER
========================================================= */

function configurarCalculoReserva() {
    const adicionales = document.querySelectorAll(
        ".opcion-adicional input"
    );

    adicionales.forEach((opcion) => {
        opcion.addEventListener(
            "change",
            actualizarResumenReserva
        );
    });
}

function calcularDiasReserva() {
    const recogida = document.getElementById(
        "reserva-fecha-recogida"
    )?.value;

    const entrega = document.getElementById(
        "reserva-fecha-entrega"
    )?.value;

    if (
        !recogida ||
        !entrega ||
        entrega <= recogida
    ) {
        return 0;
    }

    const inicio = new Date(
        `${recogida}T00:00:00`
    );

    const final = new Date(
        `${entrega}T00:00:00`
    );

    if (
        Number.isNaN(inicio.getTime()) ||
        Number.isNaN(final.getTime())
    ) {
        return 0;
    }

    return Math.ceil(
        (final - inicio) /
        (1000 * 60 * 60 * 24)
    );
}

function actualizarResumenReserva() {
    const dias = calcularDiasReserva();

    const cantidadVehiculos =
        obtenerCantidadVehiculosSeleccionada();

    const precioDiario = Number(
        vehiculoReserva?.precio || 0
    );

    const subtotal =
        precioDiario *
        dias *
        cantidadVehiculos;

    let adicionales = 0;

    document
        .querySelectorAll(
            ".opcion-adicional input:checked"
        )
        .forEach((opcion) => {
            const precioAdicional = Number(
                opcion.dataset.precio || 0
            );

            /*
             * En esta versión los servicios
             * adicionales se cobran por vehículo
             * y por día.
             */
            adicionales +=
                precioAdicional *
                dias *
                cantidadVehiculos;
        });

    /*
 * La promoción se aplica únicamente
 * sobre el costo de los vehículos.
 */
    const descuento =
        subtotal * descuentoReserva;

    const total =
        subtotal +
        adicionales -
        descuento;

    colocarTexto(
        "resumen-precio-diario",
        formatearMonedaReserva(
            precioDiario
        )
    );

    colocarTexto(
        "resumen-cantidad-dias",
        dias
    );

    colocarTexto(
        "resumen-cantidad-vehiculos",
        cantidadVehiculos
    );

    colocarTexto(
        "resumen-subtotal",
        formatearMonedaReserva(
            subtotal
        )
    );

    colocarTexto(
        "resumen-adicionales",
        formatearMonedaReserva(
            adicionales
        )
    );

    colocarTexto(
        "resumen-descuento",
        `-${formatearMonedaReserva(
            descuento
        )}`
    );

    colocarTexto(
        "resumen-total",
        formatearMonedaReserva(
            Math.max(0, total)
        )
    );
}

function colocarTexto(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }
}

/* =========================================================
   CÓDIGO PROMOCIONAL
========================================================= */

function configurarCodigoPromocional() {

    const boton =
        document.getElementById(
            "aplicar-codigo"
        );


    const campo =
        document.getElementById(
            "codigo-promocional"
        );


    const mensaje =
        document.getElementById(
            "mensaje-codigo"
        );


    if (
        !boton ||
        !campo ||
        !mensaje
    ) {

        return;

    }


    boton.addEventListener(
        "click",
        async () => {

            const codigo =
                campo.value
                    .trim()
                    .toUpperCase();


            if (!codigo) {

                descuentoReserva =
                    0;

                codigoPromocionalReserva =
                    null;


                mensaje.textContent =
                    "Escribe un código promocional.";

                mensaje.style.color =
                    "#ef4444";


                actualizarResumenReserva();

                return;

            }


            const textoBoton =
                boton.textContent;


            boton.disabled =
                true;

            boton.textContent =
                "Validando...";


            try {

                const slug =
                    obtenerSlugAgenciaReserva();


                const respuesta =
                    await fetch(
                        `/api/agencias/${encodeURIComponent(
                            slug
                        )}/promociones/validar`,
                        {

                            method:
                                "POST",

                            headers: {

                                "Content-Type":
                                    "application/json",

                                Accept:
                                    "application/json"

                            },

                            body:
                                JSON.stringify({

                                    codigo

                                })

                        }
                    );


                const datos =
                    await respuesta.json();


                if (
                    !respuesta.ok ||
                    !datos?.ok ||
                    !datos?.promocion
                ) {

                    descuentoReserva =
                        0;

                    codigoPromocionalReserva =
                        null;


                    mensaje.textContent =
                        datos?.mensaje ||
                        "El código introducido no es válido.";

                    mensaje.style.color =
                        "#ef4444";


                    mostrarNotificacion(
                        "Código no válido",
                        "Revisa el código promocional e inténtalo nuevamente."
                    );


                    actualizarResumenReserva();

                    return;

                }


                const promocion =
                    datos.promocion;


                const porcentaje =
                    Number(
                        promocion
                            .porcentajeDescuento ||
                        0
                    );


                if (
                    !Number.isFinite(
                        porcentaje
                    ) ||
                    porcentaje <= 0 ||
                    porcentaje > 100
                ) {

                    throw new Error(
                        "PORCENTAJE_PROMOCION_INVALIDO"
                    );

                }


                descuentoReserva =
                    porcentaje / 100;


                codigoPromocionalReserva =
                    String(
                        promocion.codigo ||
                        codigo
                    )
                        .trim()
                        .toUpperCase();


                campo.value =
                    codigoPromocionalReserva;


                mensaje.textContent =
                    `Código aplicado: ${porcentaje} % de descuento sobre el costo de los vehículos. No aplica a los servicios adicionales.`;

                mensaje.style.color =
                    "#16a36a";


                mostrarNotificacion(
                    "Descuento aplicado",
                    `Se aplicó un ${porcentaje} % sobre el costo de los vehículos. Los servicios adicionales no están incluidos.`
                );


                actualizarResumenReserva();


            } catch (error) {

                descuentoReserva =
                    0;

                codigoPromocionalReserva =
                    null;


                mensaje.textContent =
                    "No fue posible validar el código promocional en este momento.";

                mensaje.style.color =
                    "#ef4444";


                console.error(
                    "Error validando código promocional:",
                    error
                );


                actualizarResumenReserva();


            } finally {

                boton.disabled =
                    false;

                boton.textContent =
                    textoBoton;

            }

        }
    );


    campo.addEventListener(
        "input",
        () => {

            const codigoActual =
                campo.value
                    .trim()
                    .toUpperCase();


            if (
                codigoPromocionalReserva &&
                codigoActual !==
                    codigoPromocionalReserva
            ) {

                descuentoReserva =
                    0;

                codigoPromocionalReserva =
                    null;

                mensaje.textContent =
                    "";


                actualizarResumenReserva();

            }

        }
    );

}

/* =========================================================
   VALIDACIÓN Y REGISTRO
========================================================= */

function configurarEnvioReservacion() {
    const formulario = document.getElementById(
        "formulario-reservacion"
    );

    if (!formulario) {
        return;
    }

    const campos = formulario.querySelectorAll(
        "input[required], select[required]"
    );

    campos.forEach((campo) => {
        campo.addEventListener("blur", () => {
            validarCampoReserva(campo);
        });

        campo.addEventListener("input", () => {
            const contenedor = campo.closest(
                ".campo-reserva"
            );

            if (
                contenedor?.classList.contains(
                    "error"
                )
            ) {
                validarCampoReserva(campo);
            }
        });

        campo.addEventListener("change", () => {
            const contenedor = campo.closest(
                ".campo-reserva"
            );

            if (
                contenedor?.classList.contains(
                    "error"
                )
            ) {
                validarCampoReserva(campo);
            }
        });
    });

    formulario.addEventListener(
        "submit",
        async (evento) => {
            evento.preventDefault();

            if (reservacionEnProceso) {
                return;
            }

            if (!vehiculoReserva) {
                mostrarNotificacion(
                    "Vehículo requerido",
                    "Selecciona un vehículo antes de continuar."
                );

                return;
            }

            let formularioValido = true;

            campos.forEach((campo) => {
                if (
                    !validarCampoReserva(campo)
                ) {
                    formularioValido = false;
                }
            });

            if (!formularioValido) {
                mostrarNotificacion(
                    "Datos incompletos",
                    "Revisa los campos señalados antes de continuar."
                );

                enfocarPrimerCampoConError(
                    formulario
                );

                return;
            }

            const dias = calcularDiasReserva();

            if (dias < 1) {
    mostrarNotificacion(
        "Fechas incorrectas",
        "La fecha de devolución debe ser posterior a la fecha de recogida."
    );

    return;
}
            const cantidadSolicitada =
                obtenerCantidadVehiculosSeleccionada();

            if (
                cantidadDisponibleReserva < 1
            ) {
                mostrarNotificacion(
                    "Sin disponibilidad",
                    "No quedan unidades disponibles para las fechas seleccionadas."
                );

                return;
            }

            if (
                cantidadSolicitada >
                cantidadDisponibleReserva
            ) {
                mostrarNotificacion(
                    "Cantidad no disponible",
                    `Solo quedan ${formatearCantidadVehiculos(
                        cantidadDisponibleReserva
                    )} disponibles para esas fechas.`
                );

                actualizarControlesCantidad();

                return;
            }

            const aceptar =
                document.getElementById(
                    "aceptar-reserva"
                );

            if (!aceptar?.checked) {
                mostrarNotificacion(
                    "Aceptación necesaria",
                    "Debes aceptar los términos y condiciones."
                );

                return;
            }

            const reservacion =
                construirReservacion();

            if (!reservacion) {
                mostrarNotificacion(
                    "No se pudo registrar",
                    "Ocurrió un problema al preparar la reservación."
                );

                return;
            }

            /*
             * Se comprueba nuevamente justo antes
             * de guardar para evitar inconsistencias.
             */
            let disponibilidadFinalServidor;

try {

    disponibilidadFinalServidor =
        await consultarDisponibilidadServidorReserva();

} catch (error) {

    console.error(
        "No se pudo verificar la disponibilidad final.",
        error
    );

    mostrarNotificacion(
        "No se pudo verificar disponibilidad",
        "No fue posible comprobar la disponibilidad con el servidor. Inténtalo nuevamente."
    );

    return;
}


cantidadDisponibleReserva =
    Number(
        disponibilidadFinalServidor.cantidadDisponible
    );


mostrarEstadoDisponibilidadReserva();
actualizarControlesCantidad();
actualizarResumenReserva();


if (
    !disponibilidadFinalServidor.suficiente ||
    reservacion.cantidadVehiculos >
        cantidadDisponibleReserva
) {

    mostrarNotificacion(
        "Disponibilidad actualizada",
        `La disponibilidad cambió. Ahora solo quedan ${formatearCantidadVehiculos(
            cantidadDisponibleReserva
        )}.`
    );

    return;
}

            reservacionEnProceso = true;

            const botonConfirmar =
                formulario.querySelector(
                    ".boton-confirmar-reserva"
                );

            if (botonConfirmar) {
                botonConfirmar.disabled = true;

                botonConfirmar.innerHTML = `
                    Registrando reservación
                    <i class="fa-solid fa-spinner fa-spin"></i>
                `;
            }

           /* ---------------------------------------------------------
   CREAR PRIMERO EN MARIADB
--------------------------------------------------------- */

let reservacionServidor;

try {

    reservacionServidor =
        await crearReservacionServidorReserva(
            reservacion
        );

} catch (error) {

    reservacionEnProceso =
        false;

    if (botonConfirmar) {

        botonConfirmar.disabled =
            false;

        botonConfirmar.innerHTML = `
            Confirmar reservación
            <i class="fa-solid fa-arrow-right"></i>
        `;

    }

    console.error(
        "No fue posible crear la reservación en el servidor.",
        error
    );

    if (
        error.codigo ===
            "DISPONIBILIDAD_INSUFICIENTE" &&
        Number.isInteger(
            error.cantidadDisponible
        )
    ) {

        cantidadDisponibleReserva =
            error.cantidadDisponible;

        mostrarEstadoDisponibilidadReserva();
        actualizarControlesCantidad();
        actualizarResumenReserva();

        mostrarNotificacion(
            "Disponibilidad actualizada",
            `La disponibilidad cambió. Ahora solo quedan ${formatearCantidadVehiculos(
                cantidadDisponibleReserva
            )}.`
        );

        return;

    }

    mostrarNotificacion(
        "No se pudo registrar",
        error.message ||
        "No fue posible crear la reservación. Inténtalo nuevamente."
    );

    return;

}


/* ---------------------------------------------------------
   MARIADB YA CONFIRMÓ LA RESERVACIÓN
--------------------------------------------------------- */

aplicarReservacionServidorEnLocal(
    reservacion,
    reservacionServidor
);


/* ---------------------------------------------------------
   CONSERVAR TEMPORALMENTE EL FLUJO LOCAL
--------------------------------------------------------- */

try {

    const guardadas =
        obtenerReservacionesGuardadas();

    guardadas.push(
        reservacion
    );

    localStorage.setItem(
        obtenerClaveReservacionesReserva(),
        JSON.stringify(
            guardadas
        )
    );

    localStorage.setItem(
        obtenerClaveUltimaReservacionReserva(),
        JSON.stringify(
            reservacion
        )
    );

    localStorage.removeItem(
        obtenerClaveVehiculoSeleccionadoReserva()
    );

} catch (errorLocal) {

    console.error(
        "La reservación fue creada en MariaDB, pero no pudo guardarse la copia local.",
        errorLocal
    );

    mostrarNotificacion(
        "Reservación creada",
        `Tu solicitud ${reservacion.codigo} fue creada correctamente, pero no fue posible guardar la copia local en este navegador. Conserva este código.`
    );

    return;

}


/* ---------------------------------------------------------
   ÉXITO COMPLETO
--------------------------------------------------------- */

mostrarNotificacion(
    "Reservación registrada",
    `Tu solicitud ${reservacion.codigo} para ${formatearCantidadVehiculos(
        reservacion.cantidadVehiculos
    )} fue registrada correctamente.`
);

setTimeout(
    () => {

        const slugAgencia =
            obtenerSlugAgenciaReserva();

        
/* =========================================================
   AVYNEXO - REDIRECCIÓN A CONFIRMACIÓN

   Subdominio: URL limpia.
   Dominio principal/localhost: compatibilidad anterior.
========================================================= */

if (obtenerSlugSubdominioAgencia()) {

    window.location.href = "/confirmacion";

} else {

    window.location.href =
        `confirmacion.html?agencia=${encodeURIComponent(
            slugAgencia
        )}`;

}


    },
    1200
);
        }
    );
}

/* =========================================================
   OBTENER RESERVACIONES GUARDADAS
========================================================= */

function obtenerReservacionesGuardadas() {
    const contenido = localStorage.getItem(
    obtenerClaveReservacionesReserva()
);

    if (!contenido) {
        return [];
    }

    try {
        const reservaciones = JSON.parse(
            contenido
        );

        return Array.isArray(reservaciones)
            ? reservaciones
            : [];
    } catch (error) {
        console.error(
            "Las reservaciones guardadas no pudieron leerse.",
            error
        );

        return [];
    }
}

function enfocarPrimerCampoConError(
    formulario
) {
    const primerCampo =
        formulario.querySelector(
            ".campo-reserva.error input, " +
            ".campo-reserva.error select"
        );

    if (primerCampo) {
        primerCampo.focus();

        primerCampo.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }
}

/* =========================================================
   VALIDAR CADA CAMPO
========================================================= */

function validarCampoReserva(campo) {
    const contenedor = campo.closest(
        ".campo-reserva"
    );

    const error = contenedor?.querySelector(
        ".error-reserva"
    );

    const valor = campo.value.trim();
    let mensaje = "";

    if (!valor) {
        mensaje =
            "Este campo es obligatorio.";
    }

    if (
        campo.id === "reserva-nombre" &&
        valor &&
        valor.length < 3
    ) {
        mensaje =
            "Escribe un nombre válido.";
    }

    if (
        campo.id === "reserva-documento" &&
        valor &&
        !validarDocumentoReserva(valor)
    ) {
        mensaje =
            "Escribe una cédula o pasaporte válido.";
    }

    if (
        campo.id === "reserva-correo" &&
        valor &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
            valor
        )
    ) {
        mensaje =
            "Escribe un correo electrónico válido.";
    }

    if (
        campo.id === "reserva-telefono" &&
        valor &&
        !validarTelefonoReserva(valor)
    ) {
        mensaje =
            "Escribe un número de teléfono válido.";
    }

    if (
        campo.id === "reserva-edad" &&
        valor
    ) {
        const edad = Number(valor);

        if (
            !Number.isInteger(edad) ||
            edad < 18 ||
            edad > 85
        ) {
            mensaje =
                "La edad debe estar entre 18 y 85 años.";
        }
    }

    if (
        campo.id === "reserva-licencia" &&
        valor &&
        !validarLicenciaReserva(valor)
    ) {
        mensaje =
            "Escribe un número de licencia válido.";
    }

    if (
    campo.id ===
        "reserva-fecha-recogida" &&
    valor
) {

    const hoy =
        obtenerFechaReserva();

    const manana =
        sumarDiasReserva(
            hoy,
            1
        );

    if (
        valor < manana
    ) {

        mensaje =
            "La fecha de recogida debe ser a partir de mañana.";

    }

}

    if (
        campo.id ===
            "reserva-fecha-entrega" &&
        valor
    ) {
        const fechaRecogida =
            obtenerValorCampo(
                "reserva-fecha-recogida"
            );

        if (
            fechaRecogida &&
            valor <= fechaRecogida
        ) {
            mensaje =
                mensaje =
    "La fecha de devolución debe ser posterior a la fecha de recogida.";
        }
    }

    if (
        campo.id ===
            "reserva-cantidad-vehiculos" &&
        valor
    ) {
        const cantidad = Number(valor);

        if (
            !Number.isInteger(cantidad) ||
            cantidad < 1
        ) {
            mensaje =
                "Selecciona al menos un vehículo.";
        } else if (
            cantidadDisponibleReserva < 1
        ) {
            mensaje =
                "No hay unidades disponibles para estas fechas.";
        } else if (
            cantidad >
            cantidadDisponibleReserva
        ) {
            mensaje =
                `Solo hay ${formatearCantidadVehiculos(
                    cantidadDisponibleReserva
                )} disponibles.`;
        }
    }

    if (mensaje) {
        contenedor?.classList.add("error");

        if (error) {
            error.textContent = mensaje;
        }

        return false;
    }

    contenedor?.classList.remove("error");

    if (error) {
        error.textContent = "";
    }

    return true;
}

/* =========================================================
   VALIDACIONES AUXILIARES
========================================================= */

function validarDocumentoReserva(valor) {
    const documento = valor
        .trim()
        .replace(/\s+/g, "");

    const cedulaDominicana =
        /^\d{3}-?\d{7}-?\d{1}$/.test(
            documento
        );

    const pasaporte =
        /^(?=.*[A-Za-z0-9])[A-Za-z0-9-]{6,20}$/.test(
            documento
        );

    return (
        cedulaDominicana ||
        pasaporte
    );
}

function validarLicenciaReserva(valor) {
    const licencia = valor
        .trim()
        .replace(/\s+/g, "");

    return /^[A-Za-z0-9-]{5,25}$/.test(
        licencia
    );
}

function validarTelefonoReserva(valor) {
    const formatoPermitido =
        /^[0-9+\-()\s]{8,20}$/.test(
            valor
        );

    const cantidadDigitos = valor
        .replace(/\D/g, "")
        .length;

    return (
        formatoPermitido &&
        cantidadDigitos >= 8 &&
        cantidadDigitos <= 15
    );
}

/* =========================================================
   CONSTRUIR OBJETO DE RESERVACIÓN
========================================================= */

function construirReservacion() {
    if (!vehiculoReserva) {
        return null;
    }

    const dias = calcularDiasReserva();

    const cantidadVehiculos =
        obtenerCantidadVehiculosSeleccionada();

    const precioDiario = Number(
        vehiculoReserva.precio || 0
    );

    const subtotal =
        precioDiario *
        dias *
        cantidadVehiculos;

    const adicionalesSeleccionados = [];

    let costoAdicionales = 0;

    document
        .querySelectorAll(
            ".opcion-adicional input:checked"
        )
        .forEach((opcion) => {
            const contenedor =
                opcion.closest(
                    ".opcion-adicional"
                );

            const nombre =
                contenedor
                    ?.querySelector("strong")
                    ?.textContent
                    ?.trim() ||
                "Servicio adicional";

            const precio = Number(
                opcion.dataset.precio || 0
            );

            const costoTotal =
                precio *
                dias *
                cantidadVehiculos;

            adicionalesSeleccionados.push({
                nombre,
                precioDiario: precio,
                aplicaPorVehiculo: true,
                cantidadVehiculos,
                costoTotal
            });

            costoAdicionales +=
                costoTotal;
        });

    const descuento =
        subtotal * descuentoReserva;

    const total =
        subtotal +
        costoAdicionales -
        descuento;

    const codigo =
        crearCodigoReservacion();

    return {
        codigo,

        fechaRegistro:
            new Date().toISOString(),

        estado:
            "Pendiente de confirmación",

        agencia: {

    id:
        Number(
            vehiculoReserva.agenciaId ||
            0
        ),

    slug:
        vehiculoReserva.agenciaSlug ||
        obtenerSlugAgenciaReserva(),

    nombre:
        vehiculoReserva.agenciaNombre ||
        ""

},

        vehiculo: {
            ...vehiculoReserva
        },

        cantidadVehiculos,

        cantidadDisponibleAlReservar:
            cantidadDisponibleReserva,

        lugarRecogida:
            obtenerValorCampo(
                "reserva-ubicacion"
            ),

        lugarEntrega:
            obtenerValorCampo(
                "reserva-entrega-lugar"
            ),

        fechaRecogida:
            obtenerValorCampo(
                "reserva-fecha-recogida"
            ),

        fechaEntrega:
            obtenerValorCampo(
                "reserva-fecha-entrega"
            ),

        horaRecogida:
            obtenerValorCampo(
                "reserva-hora-recogida"
            ),

        horaEntrega:
            obtenerValorCampo(
                "reserva-hora-entrega"
            ),

        cliente: {
            nombre:
                obtenerValorCampo(
                    "reserva-nombre"
                ),

            documento:
                obtenerValorCampo(
                    "reserva-documento"
                ),

            correo:
                obtenerValorCampo(
                    "reserva-correo"
                ).toLowerCase(),

            telefono:
                obtenerValorCampo(
                    "reserva-telefono"
                ),

            edad: Number(
                obtenerValorCampo(
                    "reserva-edad"
                )
            ),

            licencia:
                obtenerValorCampo(
                    "reserva-licencia"
                )
        },

        comentarios:
            obtenerValorCampo(
                "reserva-comentarios"
            ),

        adicionales:
            adicionalesSeleccionados,

        codigoPromocional:
    codigoPromocionalReserva ||
    null,

porcentajeDescuento:
    descuentoReserva * 100,

        dias,
        precioDiario,
        subtotal,
        costoAdicionales,
        descuento,
        total
    };
}

function obtenerValorCampo(id) {
    const elemento =
        document.getElementById(id);

    return elemento?.value?.trim() || "";
}

function crearCodigoReservacion() {
    const fecha = Date.now()
        .toString()
        .slice(-8);

    const aleatorio = Math.floor(
        100 +
        Math.random() * 900
    );

    return `AR-${fecha}-${aleatorio}`;
}

/* =========================================================
   IDENTIFICACIÓN Y CRUCE DE FECHAS
========================================================= */

function obtenerIdentificadorVehiculo(
    vehiculo
) {
    if (!vehiculo) {
        return "";
    }

    if (
        vehiculo.id !== undefined &&
        vehiculo.id !== null
    ) {
        return String(vehiculo.id);
    }

    return String(
        vehiculo.nombre || ""
    )
        .toLowerCase()
        .trim();
}

function fechasReservacionSeCruzan(
    inicioNuevo,
    finNuevo,
    inicioExistente,
    finExistente
) {
    const nuevaFechaInicio = new Date(
        `${inicioNuevo}T00:00:00`
    );

    const nuevaFechaFin = new Date(
        `${finNuevo}T00:00:00`
    );

    const fechaExistenteInicio = new Date(
        `${inicioExistente}T00:00:00`
    );

    const fechaExistenteFin = new Date(
        `${finExistente}T00:00:00`
    );

    if (
        Number.isNaN(
            nuevaFechaInicio.getTime()
        ) ||
        Number.isNaN(
            nuevaFechaFin.getTime()
        ) ||
        Number.isNaN(
            fechaExistenteInicio.getTime()
        ) ||
        Number.isNaN(
            fechaExistenteFin.getTime()
        )
    ) {
        return false;
    }

    /*
     * Se permite iniciar una reservación el mismo
     * día en que termina la reservación anterior.
     */
    return (
        nuevaFechaInicio <
            fechaExistenteFin &&
        nuevaFechaFin >
            fechaExistenteInicio
    );
}

function normalizarEstadoReserva(estado) {
    return String(estado || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            ""
        )
        .trim();
}

/* =========================================================
   FUNCIONES DE FORMATO Y SEGURIDAD
========================================================= */

function formatearCantidadVehiculos(
    cantidad
) {
    const total = Number(cantidad) || 0;

    if (total === 1) {
        return "1 unidad";
    }

    return `${total} unidades`;
}

function formatearMonedaReserva(valor) {
    const numero = Number(valor);

    const cantidad =
        Number.isFinite(numero)
            ? numero
            : 0;

    return new Intl.NumberFormat(
        "en-US",
        {
            style: "currency",
            currency: "USD"
        }
    ).format(cantidad);
}

function escaparReservaHTML(texto) {
    const elemento =
        document.createElement("div");

    elemento.textContent =
        String(texto ?? "");

    return elemento.innerHTML;
}