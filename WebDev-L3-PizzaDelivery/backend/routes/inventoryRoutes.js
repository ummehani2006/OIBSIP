const express = require("express");
const { getInventory, updateInventoryStock } = require("../controllers/inventoryController");
const { authenticateJWT, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticateJWT, requireRole("admin"), getInventory);
router.patch("/:id", authenticateJWT, requireRole("admin"), updateInventoryStock);

module.exports = router;
