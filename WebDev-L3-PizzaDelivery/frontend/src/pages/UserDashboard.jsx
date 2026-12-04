import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const STATUS_FLOW = ["Order Received", "In Kitchen", "Sent to Delivery"];

export default function UserDashboard() {
  const { user, token, setPendingOrderItems } = useAuth();
  const [pizzas, setPizzas] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function fetchDashboardData() {
    try {
      const [menuRes, orderRes] = await Promise.all([
        api.get("/pizzas"),
        api.get("/orders/my"),
      ]);
      setPizzas(menuRes.data.pizzas || []);
      setOrders(orderRes.data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load dashboard.");
    }
  }

  useEffect(() => {
    fetchDashboardData();

    const defaultSocketUrl =
      window.location.port === "5000" ? window.location.origin : "http://localhost:5000";
    const socketUrl = import.meta.env.VITE_SOCKET_URL || defaultSocketUrl;
    const socket = io(socketUrl, { auth: { token } });

    socket.on("orderStatusUpdated", ({ orderId, status }) => {
      setOrders((prev) =>
        prev.map((order) => (order._id === orderId ? { ...order, status } : order))
      );
    });

    // Polling backup alongside Socket.IO
    const poll = setInterval(() => {
      api
        .get("/orders/my")
        .then(({ data }) => setOrders(data.orders || []))
        .catch(() => {});
    }, 8000);

    return () => {
      clearInterval(poll);
      socket.disconnect();
    };
  }, [token]);

  function handleQuickOrder(pizza) {
    setPendingOrderItems([
      {
        pizzaName: pizza.name,
        isCustom: false,
        base: pizza.defaultBase,
        sauce: pizza.defaultSauce,
        cheese: pizza.defaultCheese,
        vegetables: pizza.defaultVegetables || [],
        quantity: 1,
        unitPrice: pizza.price,
      },
    ]);
    navigate("/order-summary");
  }

  return (
    <div className="container">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Welcome, {user?.name}</h1>
          <p style={{ margin: "0.25rem 0 0", color: "#655a52" }}>
            Choose a signature variety or craft your own 4-step custom pizza.
          </p>
        </div>
        <Link to="/builder" className="btn btn-primary">
          + Build Custom Pizza
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section style={{ marginBottom: "2.5rem" }}>
        <h2>Available Pizza Varieties</h2>
        <div className="grid-cards">
          {pizzas.map((pizza) => (
            <article key={pizza._id} className="card">
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#d94826" }}>
                {pizza.category}
              </span>
              <h3 style={{ margin: "0.35rem 0" }}>{pizza.name}</h3>
              <p style={{ color: "#655a52", fontSize: "0.92rem" }}>{pizza.description}</p>
              <p style={{ fontSize: "0.84rem", color: "#655a52" }}>
                <strong>Base:</strong> {pizza.defaultBase} · <strong>Sauce:</strong>{" "}
                {pizza.defaultSauce}
              </p>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: "1rem",
                }}
              >
                <strong style={{ fontSize: "1.15rem" }}>₹{pizza.price}</strong>
                <button
                  type="button"
                  className="btn btn-olive"
                  onClick={() => handleQuickOrder(pizza)}
                >
                  Order Now
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>Live Order Status</h2>
        {orders.length === 0 ? (
          <div className="card">You haven&apos;t placed any orders yet.</div>
        ) : (
          <div className="form-stack">
            {orders.map((order) => {
              const currentIdx = STATUS_FLOW.indexOf(order.status);
              return (
                <article key={order._id} className="card">
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                      gap: "0.75rem",
                    }}
                  >
                    <div>
                      <strong>Order #{order._id.slice(-6).toUpperCase()}</strong> · ₹
                      {order.totalAmount}
                      <div style={{ fontSize: "0.85rem", color: "#655a52" }}>
                        {order.items.map((it) => `${it.pizzaName} (x${it.quantity})`).join(", ")}
                      </div>
                    </div>
                    <span style={{ fontSize: "0.85rem", color: "#655a52" }}>
                      {new Date(order.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="status-steps">
                    {STATUS_FLOW.map((step, idx) => (
                      <span
                        key={step}
                        className={`status-step ${idx <= currentIdx ? "active" : ""}`}
                      >
                        {step}
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
