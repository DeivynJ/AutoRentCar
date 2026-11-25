
/* =========================================================
   AVYNEXO - VALIDACIÓN DE PERÍODOS PARA REPORTES
========================================================= */

"use strict";

const PERIODOS_PERMITIDOS = new Set([
    "historico",
    "hoy",
    "semana",
    "mes",
    "anio",
    "ultimos6",
    "personalizado"
]);


/* =========================================================
   FORMATO YYYY-MM-DD
========================================================= */

function fechaISO(fecha) {

    return [
        fecha.getFullYear(),
        String(fecha.getMonth() + 1).padStart(2, "0"),
        String(fecha.getDate()).padStart(2, "0")
    ].join("-");

}


/* =========================================================
   VALIDAR FECHAS REALES
========================================================= */

function validarFechaISO(valor) {

    if (
        typeof valor !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(valor)
    ) {
        return false;
    }

    const [anio, mes, dia] =
        valor.split("-").map(Number);

    const fecha = new Date(
        Date.UTC(anio, mes - 1, dia)
    );

    return (
        fecha.getUTCFullYear() === anio &&
        fecha.getUTCMonth() === mes - 1 &&
        fecha.getUTCDate() === dia
    );

}


/* =========================================================
   OBTENER RANGO DE FECHAS
========================================================= */

function obtenerPeriodoReportes(
    parametros = {},
    referencia = new Date()
) {

    const periodo = String(
        parametros.periodo || "historico"
    ).trim().toLowerCase();

    if (!PERIODOS_PERMITIDOS.has(periodo)) {
        return {
            error: "El período seleccionado no es válido."
        };
    }

    const hoy = new Date(
        referencia.getFullYear(),
        referencia.getMonth(),
        referencia.getDate()
    );

    const anio = hoy.getFullYear();
    const mes = hoy.getMonth();

    let fechaDesde = null;
    let fechaHasta = null;

    switch (periodo) {

        case "hoy":
            fechaDesde = fechaISO(hoy);
            fechaHasta = fechaISO(hoy);
            break;

        case "semana": {

            const inicio = new Date(hoy);

            const diasDesdeLunes =
                (inicio.getDay() + 6) % 7;

            inicio.setDate(
                inicio.getDate() - diasDesdeLunes
            );

            fechaDesde = fechaISO(inicio);
            fechaHasta = fechaISO(hoy);

            break;
        }

        case "mes":
            fechaDesde = fechaISO(
                new Date(anio, mes, 1)
            );
            fechaHasta = fechaISO(hoy);
            break;

        case "anio":
            fechaDesde = fechaISO(
                new Date(anio, 0, 1)
            );
            fechaHasta = fechaISO(hoy);
            break;

        case "ultimos6":
            fechaDesde = fechaISO(
                new Date(anio, mes - 5, 1)
            );
            fechaHasta = fechaISO(hoy);
            break;

        case "personalizado": {

            const desde =
                parametros.fecha_desde;

            const hasta =
                parametros.fecha_hasta;

            if (
                !validarFechaISO(desde) ||
                !validarFechaISO(hasta)
            ) {
                return {
                    error: "Debes seleccionar dos fechas válidas."
                };
            }

            if (desde > hasta) {
                return {
                    error: "La fecha inicial no puede superar la final."
                };
            }

            fechaDesde = desde;
            fechaHasta = hasta;

            break;
        }

        case "historico":
        default:
            break;
    }

    return {
        periodo,
        fechaDesde,
        fechaHasta,
        error: null
    };

}


module.exports = {
    obtenerPeriodoReportes,
    validarFechaISO
};
