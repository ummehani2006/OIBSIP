import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const ORDER_STATUSES = ["Order Received", "In Kitchen", "Sent to Delivery"];

export default function AdminDashboard() {
  const { token } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stockDrafts, setStockDrafts] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAdminData() {
    try {
      const [invRes, ordRes] = await Promise.all([
        api.get("/inventory"),
        api.get("/orders/admin/all"),
      ]);
      const items = invRes.data.items || [];
      setInventory(items);
      setOrders(ordRes.data.orders || []);
      const drafts = {};
      items.forEach((it) => {
        drafts[it._id] = it.stock;
      });
      setStockDrafts(drafts);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin data.");
    }
  }

  useEffect(() => {
    loadAdminData();

    const defaultSocketUrl =
      window.location.port === "5000" ? window.location.origin : "http://localhost:5000";
    const socketUrl = import.meta.env.VITE_SOCKET_URL || defaultSocketUrl;
    const socket = io(socketUrl, { auth: { token } });

    socket.on("orderCreated", () => loadAdminData());
    socket.on("orderStatusUpdated", () => loadAdminData());

    return () => socket.disconnect();
  }, [token]);

  async function handleUpdateStock(itemId) {
    setError("");
    setMessage("");
    try {
      const nextStock = Number(stockDrafts[itemId]);
      await api.patch(`/inventory/${itemId}`, { stock: nextStock });
      setMessage("Inventory stock updated.");
      loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update stock.");
    }
  }

  async function handleStatusChange(orderId, status) {
    setError("");
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setOrders((prev) =>
        prev.map((order) => (order._id === orderId ? { ...order, status } : order))
      );
      setMessage(`Order status updated to "${status}".`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update order status.");
    }
  }

  const lowStockCount = inventory.filter((item) => item.stock < 20).length;
  const activeOrdersCount = orders.filter((order) => order.status !== "Sent to Delivery").length;
  const totalRevenue = orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);

  return (
    <div className="container">
      <h1>Admin Operations Dashboard</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Tracked Ingredients</span>
          <strong>{inventory.length}</strong>
        </div>
        <div className="kpi-card">
          <span>Low Stock Alerts (&lt;20)</span>
          <strong>{lowStockCount}</strong>
        </div>
        <div className="kpi-card">
          <span>Active Kitchen Orders</span>
          <strong>{activeOrdersCount}</strong>
        </div>
        <div className="kpi-card">
          <span>Confirmed Revenue</span>
          <strong>₹{totalRevenue}</strong>
        </div>
      </div>

      <section className="card" style={{ marginBottom: "2rem" }}>
        <h2>Inventory Management</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Status</th>
                <th>Manual Update</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => (
                <tr key={item._id}>
                  <td>{item.name}</td>
                  <td style={{ textTransform: "capitalize" }}>{item.category}</td>
                  <td>
                    {item.stock} {item.unit}
                  </td>
                  <td>
                    {item.stock < 20 ? (
                      <span className="badge-low">Low Stock (&lt;20)</span>
                    ) : (
                      "Healthy"
                    )}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <input
                        type="number"
                        min="0"
                        value={stockDrafts[item._id] ?? item.stock}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({ ...prev, [item._id]: e.target.value }))
                        }
                        style={{ width: "85px", padding: "0.35rem 0.5rem" }}
                      />
                      <button
                        type="button"
                        className="btn btn-olive"
                        onClick={() => handleUpdateStock(item._id)}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Incoming Orders</h2>
        {orders.length === 0 ? (
          <p>No paid orders received yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>#{order._id.slice(-6).toUpperCase()}</td>
                    <td>
                      {order.user?.name}
                      <div style={{ fontSize: "0.8rem", color: "#655a52" }}>
                        {order.user?.email}
                      </div>
                    </td>
                    <td>
                      {order.items.map((it) => `${it.pizzaName} x${it.quantity}`).join(", ")}
                    </td>
                    <td>₹{order.totalAmount}</td>
                    <td>
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
