const crypto = require("crypto");
const Razorpay = require("razorpay");
const { dataStore } = require("../services/dataStore");
const { checkLowStockAndNotify } = require("../jobs/stockMonitor");

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const hasRealTestKeys =
    keyId &&
    keySecret &&
    !keyId.includes("your_key_id") &&
    !keySecret.includes("your_razorpay_test_secret");

  if (!hasRealTestKeys) {
    return { client: null, keyId: keyId || "rzp_test_demo_mode", isDemoMode: true };
  }

  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    isDemoMode: false,
  };
}

function collectIngredientUsage(items) {
  const usage = new Map();
  const add = (category, name, qty) => {
    const key = `${category}::${name}`;
    usage.set(key, { category, name, qty: (usage.get(key)?.qty || 0) + qty });
  };

  for (const item of items) {
    const qty = item.quantity || 1;
    add("base", item.base, qty);
    add("sauce", item.sauce, qty);
    add("cheese", item.cheese, qty);
    for (const veg of item.vegetables || []) {
      add("vegetable", veg, qty);
    }
  }

  return Array.from(usage.values());
}

async function createCheckoutOrder(req, res) {
  try {
    const { items, deliveryAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "At least one pizza item is required." });
    }
    if (!deliveryAddress || !deliveryAddress.trim()) {
      return res.status(400).json({ message: "Delivery address is required." });
    }

    const requiredIngredients = collectIngredientUsage(items);
    for (const reqItem of requiredIngredients) {
      const inv = await dataStore.findInventoryByCategoryAndName(
        reqItem.category,
        reqItem.name
      );
      if (!inv || inv.stock < reqItem.qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${reqItem.name} (${reqItem.category}).`,
        });
      }
    }

    const totalAmount = items.reduce(
      (sum, item) => sum + Number(item.unitPrice) * Number(item.quantity || 1),
      0
    );

    const { client, keyId, isDemoMode } = getRazorpayClient();
    let razorpayOrder;

    if (client) {
      razorpayOrder = await client.orders.create({
        amount: Math.round(totalAmount * 100),
        currency: "INR",
        receipt: `rcpt_${Date.now()}`,
      });
    } else {
      razorpayOrder = {
        id: `order_test_${crypto.randomBytes(6).toString("hex")}`,
        amount: Math.round(totalAmount * 100),
        currency: "INR",
      };
    }

    const order = await dataStore.createOrder({
      user: req.user._id,
      items,
      totalAmount,
      deliveryAddress: deliveryAddress.trim(),
      status: "Order Received",
      paymentStatus: "Pending",
      razorpayOrderId: razorpayOrder.id,
      razorpayPaymentId: null,
    });

    return res.status(201).json({
      orderId: order._id,
      razorpayOrder,
      keyId,
      isDemoMode,
    });
  } catch (err) {
    return res.status(500).json({ message: "Failed to initiate checkout.", error: err.message });
  }
}

async function verifyPaymentAndConfirm(req, res) {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, testSuccess } =
      req.body;

    const order = await dataStore.findOrderByIdAndUser(orderId, req.user._id);
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    const { isDemoMode } = getRazorpayClient();

    if (!isDemoMode) {
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      if (expectedSignature !== razorpay_signature) {
        await dataStore.updateOrder(order._id, { paymentStatus: "Failed" });
        return res.status(400).json({ message: "Payment signature verification failed." });
      }
    } else if (!testSuccess) {
      await dataStore.updateOrder(order._id, { paymentStatus: "Failed" });
      return res.status(400).json({ message: "Test payment was cancelled." });
    }

    const usage = collectIngredientUsage(order.items);
    for (const entry of usage) {
      await dataStore.decrementInventory(entry.category, entry.name, entry.qty);
    }

    const updatedOrder = await dataStore.updateOrder(order._id, {
      paymentStatus: "Paid",
      razorpayPaymentId:
        razorpay_payment_id || `pay_test_${crypto.randomBytes(6).toString("hex")}`,
    });

    await checkLowStockAndNotify();

    const io = req.app.get("io");
    if (io) {
      io.to("admins").emit("orderCreated", updatedOrder);
    }

    return res.json({
      message: "Payment verified and order confirmed!",
      order: updatedOrder,
    });
  } catch (err) {
    return res.status(500).json({ message: "Payment verification failed.", error: err.message });
  }
}

module.exports = { createCheckoutOrder, verifyPaymentAndConfirm };
