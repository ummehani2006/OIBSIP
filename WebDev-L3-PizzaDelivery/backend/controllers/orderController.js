const { dataStore } = require("../services/dataStore");

const ALLOWED_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];

async function getMyOrders(req, res) {
  try {
    const orders = await dataStore.listUserPaidOrders(req.user._id);
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: "Failed to load your orders.", error: err.message });
  }
}

async function getAllOrders(req, res) {
  try {
    const orders = await dataStore.listAllPaidOrders();
    return res.json({ orders });
  } catch (err) {
    return res.status(500).json({ message: "Failed to load orders.", error: err.message });
  }
}

async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid order status value." });
    }

    const order = await dataStore.updateOrder(id, { status });
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    const userId = order.user?._id || order.user;
    const io = req.app.get("io");
    if (io) {
      io.to(`user:${userId}`).emit("orderStatusUpdated", {
        orderId: order._id,
        status: order.status,
      });
      io.to("admins").emit("orderStatusUpdated", {
        orderId: order._id,
        status: order.status,
      });
    }

    return res.json({ message: "Order status updated.", order });
  } catch (err) {
    return res.status(500).json({ message: "Status update failed.", error: err.message });
  }
}

module.exports = { getMyOrders, getAllOrders, updateOrderStatus };
