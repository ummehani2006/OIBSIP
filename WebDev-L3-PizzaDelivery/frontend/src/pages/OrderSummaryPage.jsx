import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function OrderSummaryPage() {
  const { user, pendingOrderItems, setPendingOrderItems } = useAuth();
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoModal, setDemoModal] = useState(null);
  const navigate = useNavigate();

  const totalAmount = pendingOrderItems.reduce(
    (sum, item) => sum + item.unitPrice * (item.quantity || 1),
    0
  );

  async function confirmOrderPayment(payload) {
    await api.post("/payments/verify", payload);
    setPendingOrderItems([]);
    navigate("/dashboard");
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setError("");
    if (!deliveryAddress.trim()) {
      setError("Please enter a delivery address.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post("/payments/create-order", {
        items: pendingOrderItems,
        deliveryAddress,
      });

      if (data.isDemoMode || typeof window.Razorpay !== "function") {
        setDemoModal(data);
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: "PizzaCraft Kitchen",
        description: "Fresh Handcrafted Pizza Order",
        order_id: data.razorpayOrder.id,
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        handler: async (response) => {
          await confirmOrderPayment({
            orderId: data.orderId,
            ...response,
          });
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || "Payment initiation failed.");
    } finally {
      setLoading(false);
    }
  }

  if (pendingOrderItems.length === 0) {
    return (
      <div className="container">
        <div className="card">
          <h2>Order Summary</h2>
          <p>Your cart is currently empty.</p>
          <Link to="/dashboard" className="btn btn-primary">
            Browse Menu
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Order Summary</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        {pendingOrderItems.map((item, idx) => (
          <div key={idx} style={{ paddingBottom: "1rem", borderBottom: "1px solid #e6ddd2" }}>
            <h3>
              {item.pizzaName} (x{item.quantity}) — ₹{item.unitPrice * item.quantity}
            </h3>
            <p style={{ margin: 0, color: "#655a52" }}>
              <strong>Base:</strong> {item.base} · <strong>Sauce:</strong> {item.sauce} ·{" "}
              <strong>Cheese:</strong> {item.cheese}
            </p>
            <p style={{ margin: "0.25rem 0 0", color: "#655a52" }}>
              <strong>Vegetables:</strong>{" "}
              {item.vegetables?.length ? item.vegetables.join(", ") : "None"}
            </p>
          </div>
        ))}
        <h2 style={{ marginTop: "1rem" }}>Total Payable: ₹{totalAmount}</h2>
      </div>

      <form onSubmit={handleCheckout} className="card form-stack">
        <div className="field">
          <label htmlFor="deliveryAddr">Delivery Address</label>
          <textarea
            id="deliveryAddr"
            rows="3"
            placeholder="Street, Apartment, City, PIN"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Processing..." : `Pay ₹${totalAmount} with Razorpay (Test Mode)`}
        </button>
      </form>

      {demoModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-box">
            <h2>Razorpay Test Mode Checkout</h2>
            <p>
              Test Order ID: <code>{demoModal.razorpayOrder.id}</code>
            </p>
            <p>
              Amount: <strong>₹{demoModal.razorpayOrder.amount / 100}</strong>
            </p>
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.25rem" }}>
              <button
                type="button"
                className="btn btn-olive"
                onClick={() =>
                  confirmOrderPayment({
                    orderId: demoModal.orderId,
                    testSuccess: true,
                  })
                }
              >
                Success
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setDemoModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
