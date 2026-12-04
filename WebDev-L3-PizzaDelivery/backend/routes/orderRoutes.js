const express = require("express");
const {
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} = require("../controllers/orderController");
const { authenticateJWT, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/my", authenticateJWT, requireRole("user"), getMyOrders);
router.get("/admin/all", authenticateJWT, requireRole("admin"), getAllOrders);
router.patch("/:id/status", authenticateJWT, requireRole("admin"), updateOrderStatus);

module.exports = router;
