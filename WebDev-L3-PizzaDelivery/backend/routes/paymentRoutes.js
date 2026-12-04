const express = require("express");
const {
  createCheckoutOrder,
  verifyPaymentAndConfirm,
} = require("../controllers/paymentController");
const { authenticateJWT, requireRole } = require("../middleware/auth");

const router = express.Router();

router.post("/create-order", authenticateJWT, requireRole("user"), createCheckoutOrder);
router.post("/verify", authenticateJWT, requireRole("user"), verifyPaymentAndConfirm);

module.exports = router;
