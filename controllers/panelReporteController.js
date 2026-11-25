/* =========================================================
   AVYNEXO - REPORTES DEL PANEL DE AGENCIA
========================================================= */

const {
    pool
} = require(
    "../config/database"
);

const {
    obtenerPeriodoReportes
} = require(
    "../utils/periodoReportes"
);


const MESES_CORTOS = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic"
];


/* =========================================================
   AYUDAS
========================================================= */

function normalizarNumero(valor) {
    return Number(valor || 0);
}


/* =========================================================
   SERIE TEMPORAL PARA LOS REPORTES
========================================================= */

function construirSeriePorPeriodo(
    filas,
    filtros,
    agruparPorDia
) {

    const ahora = new Date();

    const hoy = [
        ahora.getFullYear(),
        String(ahora.getMonth() + 1).padStart(2, "0"),
        String(ahora.getDate()).padStart(2, "0")
    ].join("-");

    const primerRegistro = filas.length
        ? String(filas[0].periodo)
        : hoy.slice(0, 7);

    const desde =
        filtros.fechaDesde ||
        (
            agruparPorDia
                ? primerRegistro
                : `${primerRegistro.slice(0, 7)}-01`
        );

    const hasta =
        filtros.fechaHasta || hoy;

    const inicio =
        new Date(`${desde}T00:00:00Z`);

    const fin =
        new Date(`${hasta}T00:00:00Z`);

    if (!agruparPorDia) {
        inicio.setUTCDate(1);
        fin.setUTCDate(1);
    }

    /*
     * Límite visual de 120 meses.
     * Los indicadores conservan el período completo.
     */

    let recortado = false;

    if (!agruparPorDia) {

        const limite = new Date(fin);

        limite.setUTCMonth(
            limite.getUTCMonth() - 119
        );

        if (inicio < limite) {
            inicio.setTime(limite.getTime());
            recortado = true;
        }

    }

    const mapa = new Map(
        filas.map(fila => [
            String(fila.periodo),
            normalizarNumero(fila.total)
        ])
    );

    const etiquetas = [];
    const valores = [];

    const cursor = new Date(inicio);

    while (cursor <= fin) {

        const anio = cursor.getUTCFullYear();

        const mes = String(
            cursor.getUTCMonth() + 1
        ).padStart(2, "0");

        const dia = String(
            cursor.getUTCDate()
        ).padStart(2, "0");

        const clave = agruparPorDia
            ? `${anio}-${mes}-${dia}`
            : `${anio}-${mes}`;

        const etiqueta = agruparPorDia
            ? `${dia} ${MESES_CORTOS[cursor.getUTCMonth()]}`
            : `${MESES_CORTOS[cursor.getUTCMonth()]} ${anio}`;

        etiquetas.push(etiqueta);

        valores.push(
            mapa.get(clave) || 0
        );

        if (agruparPorDia) {
            cursor.setUTCDate(
                cursor.getUTCDate() + 1
            );
        } else {
            cursor.setUTCMonth(
                cursor.getUTCMonth() + 1
            );
        }

    }

    return {
        etiquetas,
        valores,
        granularidad: agruparPorDia ? "día" : "mes",
        recortado
    };

}


/* =========================================================
   MOSTRAR REPORTES GENERALES
========================================================= */

async function mostrarReportesPanel(
    req,
    res
) {

    let conexion;

    try {

        const agenciaId =
            Number(req.agencia?.id);

        if (
            !Number.isInteger(agenciaId) ||
            agenciaId <= 0
        ) {
            return res
                .status(403)
                .send(
                    "No fue posible identificar la agencia."
                );
        }

        /* =========================================================
   FILTROS DE REPORTES
========================================================= */

const filtros = obtenerPeriodoReportes(req.query);

if (filtros.error) {
    return res.status(400).send(filtros.error);
}

const hayRango = Boolean(filtros.fechaDesde);

const filtroReservaciones = hayRango
    ? `
        AND fecha_creacion >= ?
        AND fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
      `
    : "";

const filtroPagos = hayRango
    ? `
        AND fecha_validacion >= ?
        AND fecha_validacion < DATE_ADD(?, INTERVAL 1 DAY)
      `
    : "";

const filtroModelos = hayRango
    ? `
        AND r.fecha_creacion >= ?
        AND r.fecha_creacion < DATE_ADD(?, INTERVAL 1 DAY)
      `
    : "";

const parametrosReservaciones = hayRango
    ? [agenciaId, filtros.fechaDesde, filtros.fechaHasta]
    : [agenciaId];

const parametrosPagos = hayRango
    ? [agenciaId, filtros.fechaDesde, filtros.fechaHasta]
    : [agenciaId];

        conexion =
            await pool.getConnection();


        /* -------------------------------------------------
           RESUMEN DE RESERVACIONES
        ------------------------------------------------- */

        const resumenReservacionesFilas =
            await conexion.query(
                `
                SELECT
                    COUNT(*) AS total,

                    SUM(
                        CASE
                            WHEN estado = 'pendiente'
                                THEN 1
                            ELSE 0
                        END
                    ) AS pendientes,

                    SUM(
                        CASE
                            WHEN estado = 'confirmada'
                                THEN 1
                            ELSE 0
                        END
                    ) AS confirmadas,

                    SUM(
                        CASE
                            WHEN estado = 'en_curso'
                                THEN 1
                            ELSE 0
                        END
                    ) AS en_curso,

                    SUM(
                        CASE
                            WHEN estado = 'finalizada'
                                THEN 1
                            ELSE 0
                        END
                    ) AS finalizadas,

                    SUM(
                        CASE
                            WHEN estado = 'rechazada'
                                THEN 1
                            ELSE 0
                        END
                    ) AS rechazadas,

                    SUM(
                        CASE
                            WHEN estado = 'cancelada'
                                THEN 1
                            ELSE 0
                        END
                    ) AS canceladas

                FROM reservaciones
                WHERE agencia_id = ?
                ${filtroReservaciones}
                `,
                parametrosReservaciones
            );

        const resumenReservaciones =
            resumenReservacionesFilas[0] || {};


        /* -------------------------------------------------
           RESUMEN DE PAGOS CONFIRMADOS
        ------------------------------------------------- */

        const pagosConfirmadosFilas =
            await conexion.query(
                `
                SELECT
                    moneda,
                    COALESCE(
                        SUM(monto),
                        0
                    ) AS total
                FROM pagos_reservacion
                WHERE agencia_id = ?
                AND estado = 'confirmado'
                ${filtroPagos}
                GROUP BY moneda
                `,
                parametrosPagos
            );

        const ingresosConfirmados = {
            USD: 0,
            DOP: 0,
            otrasMonedas: []
        };

        pagosConfirmadosFilas.forEach((fila) => {

            const moneda =
                String(
                    fila.moneda || ""
                ).toUpperCase();

            const total =
                normalizarNumero(
                    fila.total
                );

            if (moneda === "USD") {
                ingresosConfirmados.USD = total;
                return;
            }

            if (moneda === "DOP") {
                ingresosConfirmados.DOP = total;
                return;
            }

            if (moneda) {
                ingresosConfirmados.otrasMonedas.push({
                    moneda,
                    total
                });
            }

        });

        /* -------------------------------------------------
           RESUMEN DE VEHÍCULOS
        ------------------------------------------------- */

        const resumenVehiculosFilas =
            await conexion.query(
                `
                SELECT
                    COUNT(*) AS total,

                    SUM(
                        CASE
                            WHEN estado = 'disponible'
                                THEN 1
                            ELSE 0
                        END
                    ) AS disponibles,

                    SUM(
                        CASE
                            WHEN estado = 'alquilado'
                                THEN 1
                            ELSE 0
                        END
                    ) AS alquilados,

                    SUM(
                        CASE
                            WHEN estado = 'mantenimiento'
                                THEN 1
                            ELSE 0
                        END
                    ) AS mantenimiento

                FROM vehiculos
                WHERE agencia_id = ?
                `,
                [agenciaId]
            );

        const resumenVehiculos =
            resumenVehiculosFilas[0] || {};

        /* -------------------------------------------------
           CLIENTES ÚNICOS
        ------------------------------------------------- */

        const clientesUnicosFilas =
            await conexion.query(
                `
                SELECT COUNT(*) AS total
                FROM (
                    SELECT DISTINCT
                        CASE
                            WHEN
                                TRIM(
                                    COALESCE(
                                        cliente_correo,
                                        ''
                                    )
                                ) <> ''
                            THEN
                                LOWER(
                                    TRIM(
                                        cliente_correo
                                    )
                                )
                            ELSE
                                CONCAT(
                                    'tel:',
                                    TRIM(cliente_telefono)
                                )
                        END AS cliente_ref
                    FROM reservaciones
                    WHERE agencia_id = ?
                    ${filtroReservaciones}
                    ) AS clientes
                     `,
                     parametrosReservaciones
            );

        const clientesUnicos =
            clientesUnicosFilas[0] || {};

/* =========================================================
   GRÁFICO DINÁMICO SEGÚN EL PERÍODO
========================================================= */

const diferenciaDias =
    filtros.fechaDesde && filtros.fechaHasta
        ? (
            Date.parse(
                `${filtros.fechaHasta}T00:00:00Z`
            ) -
            Date.parse(
                `${filtros.fechaDesde}T00:00:00Z`
            )
        ) / 86400000
        : Infinity;

const agruparPorDia =
    diferenciaDias <= 30;

const expresionPeriodo = agruparPorDia
    ? "DATE_FORMAT(fecha_creacion, '%Y-%m-%d')"
    : "DATE_FORMAT(fecha_creacion, '%Y-%m')";

const reservacionesMensualesFilas =
    await conexion.query(
        `
        SELECT
            ${expresionPeriodo} AS periodo,
            COUNT(*) AS total

        FROM reservaciones

        WHERE agencia_id = ?
        ${filtroReservaciones}

        GROUP BY ${expresionPeriodo}

        ORDER BY periodo ASC
        `,
        parametrosReservaciones
    );

const graficoReservaciones =
    construirSeriePorPeriodo(
        reservacionesMensualesFilas,
        filtros,
        agruparPorDia
    );

        /* -------------------------------------------------
           DISTRIBUCIÓN POR ESTADO
        ------------------------------------------------- */

        const graficoEstados = {
            etiquetas: [
                "Pendientes",
                "Confirmadas",
                "En curso",
                "Finalizadas",
                "Rechazadas",
                "Canceladas"
            ],

            valores: [
                normalizarNumero(
                    resumenReservaciones.pendientes
                ),
                normalizarNumero(
                    resumenReservaciones.confirmadas
                ),
                normalizarNumero(
                    resumenReservaciones.en_curso
                ),
                normalizarNumero(
                    resumenReservaciones.finalizadas
                ),
                normalizarNumero(
                    resumenReservaciones.rechazadas
                ),
                normalizarNumero(
                    resumenReservaciones.canceladas
                )
            ]
        };


        /* -------------------------------------------------
           MODELOS MÁS RESERVADOS
        ------------------------------------------------- */

        const modelosMasReservados =
            await conexion.query(
                `
                SELECT
                    m.id,
                    m.marca,
                    m.nombre,
                    COUNT(r.id) AS total_reservaciones

                FROM modelos_vehiculos m

                INNER JOIN reservaciones r
                    ON r.modelo_id = m.id
                   AND r.agencia_id = m.agencia_id

                WHERE m.agencia_id = ?
                ${filtroModelos}
                
                GROUP BY
                    m.id,
                    m.marca,
                    m.nombre

                ORDER BY
                    total_reservaciones DESC,
                    m.marca ASC,
                    m.nombre ASC

                LIMIT 5
                `,
                parametrosReservaciones
            );

        /* -------------------------------------------------
           RESUMEN GENERAL
        ------------------------------------------------- */

        const resumen = {
            totalReservaciones:
                normalizarNumero(
                    resumenReservaciones.total
                ),

            pendientes:
                normalizarNumero(
                    resumenReservaciones.pendientes
                ),

            confirmadas:
                normalizarNumero(
                    resumenReservaciones.confirmadas
                ),

            enCurso:
                normalizarNumero(
                    resumenReservaciones.en_curso
                ),

            finalizadas:
                normalizarNumero(
                    resumenReservaciones.finalizadas
                ),

            rechazadas:
                normalizarNumero(
                    resumenReservaciones.rechazadas
                ),

            canceladas:
                normalizarNumero(
                    resumenReservaciones.canceladas
                ),

            totalVehiculos:
                normalizarNumero(
                    resumenVehiculos.total
                ),

            vehiculosDisponibles:
                normalizarNumero(
                    resumenVehiculos.disponibles
                ),

            vehiculosAlquilados:
                normalizarNumero(
                    resumenVehiculos.alquilados
                ),

            vehiculosMantenimiento:
                normalizarNumero(
                    resumenVehiculos.mantenimiento
                ),

            clientesUnicos:
                normalizarNumero(
                    clientesUnicos.total
                ),

            ingresosUSD:
                normalizarNumero(
                    ingresosConfirmados.USD
                ),

            ingresosDOP:
                normalizarNumero(
                    ingresosConfirmados.DOP
                )
        };


        return res.render(
            "panel/reportes/index",
            {
                titulo: "Reportes",
                subtituloPagina: "Análisis del negocio",
                paginaActual: "reportes",

                usuario: req.usuarioAgencia,
                agencia: req.agencia,
                suscripcion: req.suscripcion,
                plan: req.plan,

                resumen,
                
                filtros,
                
                ingresosConfirmados,

                graficoReservaciones,
                graficoReservacionesJson:
                    JSON.stringify(
                        graficoReservaciones
                    ),

                graficoEstados,
                graficoEstadosJson:
                    JSON.stringify(
                        graficoEstados
                    ),

                modelosMasReservados
            }
        );

    } catch (error) {

        console.error(
            "Error cargando reportes del panel:",
            error
        );

        return res
            .status(500)
            .send(
                "No fue posible cargar los reportes de la agencia."
            );

    } finally {

        if (conexion) {
            conexion.release();
        }

    }

}

/* =========================================================
   EXPORTACIONES
========================================================= */

module.exports = {
    mostrarReportesPanel
};