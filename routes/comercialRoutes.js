/* =========================================================
   AVYNEXO - RUTAS COMERCIALES
========================================================= */

const express =
    require("express");


const {

    mostrarInicioComercial

} = require(
    "../controllers/comercialController"
);


const router =
    express.Router();


/* =========================================================
   PÁGINA COMERCIAL PRINCIPAL
========================================================= */

router.get(

    "/",

    mostrarInicioComercial

);


/* =========================================================
   EXPORTACIÓN
========================================================= */

module.exports =
    router;