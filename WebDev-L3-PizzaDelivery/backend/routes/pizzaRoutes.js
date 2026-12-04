const express = require("express");
const { getMenuAndBuilderOptions } = require("../controllers/pizzaController");
const { authenticateJWT } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticateJWT, getMenuAndBuilderOptions);

module.exports = router;
