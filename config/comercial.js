
/* =========================================================
   AVYNEXO - CONFIGURACIÓN COMERCIAL CENTRALIZADA
========================================================= */

"use strict";


/* =========================================================
   CONTACTO COMERCIAL
========================================================= */

const whatsappComercial =
    "https://wa.me/18492766030";


function crearEnlaceWhatsApp(mensaje) {

    return whatsappComercial +
        "?text=" +
        encodeURIComponent(mensaje);

}


/* =========================================================
   PLANES COMERCIALES AVYNEXO
========================================================= */

const planesComerciales = [

    {
        nombre: "Inicial",

        etiqueta: "Para comenzar",

        icono: "fa-car-side",

        destacado: false,

        descripcion:
            "Ideal para agencias que desean digitalizar y organizar sus operaciones de alquiler.",

        caracteristicas: [

            "Gestión de vehículos y reservas",

            "Administración de clientes",

            "Panel de gestión de agencia",

            "Catálogo público de vehículos"

        ]
    },

    {
        nombre: "Profesional",

        etiqueta: "Mayor capacidad",

        icono: "fa-chart-line",

        destacado: true,

        descripcion:
            "Pensado para agencias en crecimiento que necesitan administrar más operaciones y recursos.",

        caracteristicas: [

            "Gestión de vehículos y reservas",

            "Administración de sucursales",

            "Control y seguimiento de pagos",

            "Administración de personal"

        ]
    },

    {
        nombre: "Empresarial",

        etiqueta: "Para expandirse",

        icono: "fa-building",

        destacado: false,

        descripcion:
            "Una solución para empresas que necesitan coordinar múltiples operaciones y sucursales.",

        caracteristicas: [

            "Administración de varias sucursales",

            "Gestión de vehículos y clientes",

            "Coordinación de operaciones",

            "Mayor capacidad según el plan"

        ]
    }

];


/* =========================================================
   EXPORTACIONES
========================================================= */

module.exports = {

    planesComerciales,

    crearEnlaceWhatsApp

};
