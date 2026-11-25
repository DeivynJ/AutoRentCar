
/* =========================================================
   AVYNEXO - GRÁFICOS DE REPORTES
========================================================= */

(() => {
    "use strict";

    function iniciarGraficos() {

        const canvasMensual = document.getElementById(
            "avx-grafico-reservaciones"
        );

        const canvasEstados = document.getElementById(
            "avx-grafico-estados"
        );

        if (!canvasMensual || !canvasEstados) {
            return;
        }

        function mostrarMensaje(canvas, mensaje) {

            canvas.parentElement.hidden = true;

            const mensajeId =
                canvas.id === "avx-grafico-reservaciones"
                    ? "avx-mensaje-reservaciones"
                    : "avx-mensaje-estados";

            const elemento = document.getElementById(
                mensajeId
            );

            if (elemento) {
                elemento.textContent = mensaje;
                elemento.hidden = false;
            }

        }

        if (typeof window.Chart === "undefined") {

            mostrarMensaje(
                canvasMensual,
                "No fue posible cargar el gráfico. Verifica la conexión."
            );

            mostrarMensaje(
                canvasEstados,
                "No fue posible cargar el gráfico. Verifica la conexión."
            );

            return;
        }

        function leerSerie(canvas) {

            try {
                const datos = JSON.parse(
                    canvas.dataset.serie || "{}"
                );

                if (
                    !Array.isArray(datos.etiquetas) ||
                    !Array.isArray(datos.valores) ||
                    datos.etiquetas.length !== datos.valores.length
                ) {
                    throw new Error("Datos inválidos");
                }

                return {
                    etiquetas: datos.etiquetas,
                    valores: datos.valores.map(
                        valor => Math.max(0, Number(valor) || 0)
                    )
                };

            } catch {
                mostrarMensaje(
                    canvas,
                    "No fue posible interpretar los datos del gráfico."
                );

                return null;
            }

        }

        const mensual = leerSerie(canvasMensual);
        const estados = leerSerie(canvasEstados);

        const raiz = document.documentElement;

        function coloresTema() {

            const estilos = getComputedStyle(raiz);

            return {
                primario:
                    estilos.getPropertyValue("--panel-primary").trim()
                    || "#0b1f3a",

                acento:
                    estilos.getPropertyValue("--panel-accent").trim()
                    || "#ff8a00",

                acentoRgb:
                    estilos.getPropertyValue("--panel-accent-rgb").trim()
                    || "255,138,0",

                texto:
                    estilos.getPropertyValue("--panel-text-soft").trim()
                    || "#748196",

                borde:
                    estilos.getPropertyValue("--panel-border").trim()
                    || "#e5eaf1"
            };

        }

        const tema = coloresTema();

        window.Chart.defaults.font.family =
            "Montserrat, Arial, sans-serif";

        window.Chart.defaults.color = tema.texto;

        const graficos = [];

        if (mensual) {

            const total = mensual.valores.reduce(
                (suma, valor) => suma + valor,
                0
            );

            if (!total) {

                mostrarMensaje(
                    canvasMensual,
                    "Todavía no hay reservaciones durante los últimos seis meses."
                );

            } else {

                const contexto = canvasMensual.getContext("2d");

                const degradado = contexto.createLinearGradient(
                    0, 0, 0, 300
                );

                degradado.addColorStop(
                    0,
                    `rgba(${tema.acentoRgb}, 0.28)`
                );

                degradado.addColorStop(
                    1,
                    `rgba(${tema.acentoRgb}, 0.01)`
                );

                graficos.push(new window.Chart(canvasMensual, {

                    type: "line",

                    data: {
                        labels: mensual.etiquetas,

                        datasets: [{
                            label: "Reservaciones",
                            data: mensual.valores,
                            borderColor: tema.acento,
                            backgroundColor: degradado,
                            fill: true,
                            tension: 0.36,
                            borderWidth: 3,
                            pointRadius: 4,
                            pointHoverRadius: 7,
                            pointBackgroundColor: tema.acento
                        }]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                            intersect: false,
                            mode: "index"
                        },
                        plugins: {
                            legend: {
                                display: false
                            },
                            tooltip: {
                                backgroundColor: tema.primario,
                                padding: 12,
                                cornerRadius: 10
                            }
                        },
                        scales: {
                            x: {
                                grid: {
                                    display: false
                                },
                                ticks: {
                                    color: tema.texto
                                }
                            },
                            y: {
                                beginAtZero: true,
                                ticks: {
                                    precision: 0,
                                    color: tema.texto
                                },
                                grid: {
                                    color: tema.borde
                                }
                            }
                        }
                    }

                }));

            }

        }

        if (estados) {

            const total = estados.valores.reduce(
                (suma, valor) => suma + valor,
                0
            );

            if (!total) {

                mostrarMensaje(
                    canvasEstados,
                    "Todavía no existen reservaciones para analizar."
                );

            } else {

                graficos.push(new window.Chart(canvasEstados, {

                    type: "doughnut",

                    data: {
                        labels: estados.etiquetas,

                        datasets: [{
                            data: estados.valores,
                            
backgroundColor: (context) => {

    const etiqueta = String(
        context.chart.data.labels?.[context.dataIndex] ?? ""
    )
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

    // Pendiente - Naranja
    if (etiqueta.includes("pendient")) {
        return "#F59E0B";
    }

    // Confirmada - Verde
    if (etiqueta.includes("confirmad")) {
        return "#3B82F6";
    }

    // En curso - Azul
    if (etiqueta.includes("curso")) {
        return "#A855F7";
    }

    // Finalizada - Morado
    if (etiqueta.includes("finalizad")) {
        return "#22C55E";
    }

    // Rechazada - Rojo
    if (etiqueta.includes("rechazad")) {
        return "#EF4444";
    }

    // Cancelada - Rojo oscuro
    if (etiqueta.includes("cancelad")) {
        return "#DC2626";
    }

    return "#94A3B8";

},

                            borderWidth: 0,
                            hoverOffset: 8,
                            spacing: 3,
                            borderRadius: 5
                        }]
                    },

                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        cutout: "72%",
                        plugins: {
                            legend: {
                                position: "bottom",
                                labels: {
                                    color: tema.texto,
                                    usePointStyle: true,
                                    padding: 13,
                                    boxWidth: 9,
                                    font: {
                                        size: 11
                                    }
                                }
                            },
                            tooltip: {
                                backgroundColor: tema.primario,
                                padding: 12,
                                cornerRadius: 10
                            }
                        }
                    }

                }));

            }

        }

        /*
         * Actualiza los textos de los gráficos
         * cuando cambia el modo claro u oscuro.
         */

        const observador = new MutationObserver(() => {

            const colores = coloresTema();

            graficos.forEach((grafico) => {

                grafico.options.plugins.legend.labels.color =
                    colores.texto;

                if (grafico.options.scales?.x) {
                    grafico.options.scales.x.ticks.color =
                        colores.texto;

                    grafico.options.scales.y.ticks.color =
                        colores.texto;

                    grafico.options.scales.y.grid.color =
                        colores.borde;
                }

                grafico.update("none");

            });

        });

        observador.observe(raiz, {
            attributes: true,
            attributeFilter: ["data-panel-tema"]
        });

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            iniciarGraficos,
            { once: true }
        );

    } else {

        iniciarGraficos();

    }

})();
