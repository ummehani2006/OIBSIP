import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function CustomPizzaBuilder() {
  const [options, setOptions] = useState({ bases: [], sauces: [], cheeses: [], vegetables: [] });
  const [step, setStep] = useState(1);
  const [selectedBase, setSelectedBase] = useState(null);
  const [selectedSauce, setSelectedSauce] = useState(null);
  const [selectedCheese, setSelectedCheese] = useState(null);
  const [selectedVegetables, setSelectedVegetables] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const { setPendingOrderItems } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/pizzas")
      .then(({ data }) => setOptions(data.builderOptions))
      .catch((err) => setError(err.response?.data?.message || "Failed to load ingredients."));
  }, []);

  function toggleVegetable(vegItem) {
    setSelectedVegetables((prev) => {
      const exists = prev.some((v) => v._id === vegItem._id);
      return exists ? prev.filter((v) => v._id !== vegItem._id) : [...prev, vegItem];
    });
  }

  function calculateTotal() {
    const basePrice = selectedBase?.price || 0;
    const saucePrice = selectedSauce?.price || 0;
    const cheesePrice = selectedCheese?.price || 0;
    const vegPrice = selectedVegetables.reduce((sum, v) => sum + v.price, 0);
    return (basePrice + saucePrice + cheesePrice + vegPrice) * quantity;
  }

  function handleProceedToSummary() {
    if (!selectedBase || !selectedSauce || !selectedCheese) {
      setError("Please complete Steps 1, 2, and 3 before continuing.");
      return;
    }

    const unitPrice =
      selectedBase.price +
      selectedSauce.price +
      selectedCheese.price +
      selectedVegetables.reduce((sum, v) => sum + v.price, 0);

    setPendingOrderItems([
      {
        pizzaName: `Custom ${selectedBase.name}`,
        isCustom: true,
        base: selectedBase.name,
        sauce: selectedSauce.name,
        cheese: selectedCheese.name,
        vegetables: selectedVegetables.map((v) => v.name),
        quantity,
        unitPrice,
      },
    ]);
    navigate("/order-summary");
  }

  return (
    <div className="container">
      <h1>Custom Pizza Builder</h1>
      <p style={{ color: "#655a52" }}>
        Step {step} of 4 — Select your handcrafted base, sauce, cheese, and vegetables.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="builder-layout">
        <div className="card">
        <div className="status-steps" style={{ marginBottom: "1.25rem" }}>
          {[1, 2, 3, 4].map((num) => (
            <button
              key={num}
              type="button"
              className={`status-step ${step === num ? "active" : ""}`}
              style={{ border: 0, cursor: "pointer" }}
              onClick={() => setStep(num)}
            >
              Step {num}:{" "}
              {num === 1
                ? "Base"
                : num === 2
                ? "Sauce"
                : num === 3
                ? "Cheese"
                : "Vegetables"}
            </button>
          ))}
        </div>

        {step === 1 && (
          <div>
            <h2>Step 1: Choose a Pizza Base (5 options)</h2>
            <div className="option-grid">
              {options.bases.map((base) => (
                <button
                  key={base._id}
                  type="button"
                  className={`option-card ${selectedBase?._id === base._id ? "selected" : ""}`}
                  onClick={() => setSelectedBase(base)}
                >
                  <strong>{base.name}</strong>
                  <div>₹{base.price}</div>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedBase}
              onClick={() => setStep(2)}
            >
              Next: Choose Sauce &rarr;
            </button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2>Step 2: Choose a Sauce (5 options)</h2>
            <div className="option-grid">
              {options.sauces.map((sauce) => (
                <button
                  key={sauce._id}
                  type="button"
                  className={`option-card ${selectedSauce?._id === sauce._id ? "selected" : ""}`}
                  onClick={() => setSelectedSauce(sauce)}
                >
                  <strong>{sauce.name}</strong>
                  <div>₹{sauce.price}</div>
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                &larr; Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedSauce}
                onClick={() => setStep(3)}
              >
                Next: Choose Cheese &rarr;
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2>Step 3: Choose a Cheese Type</h2>
            <div className="option-grid">
              {options.cheeses.map((cheese) => (
                <button
                  key={cheese._id}
                  type="button"
                  className={`option-card ${selectedCheese?._id === cheese._id ? "selected" : ""}`}
                  onClick={() => setSelectedCheese(cheese)}
                >
                  <strong>{cheese.name}</strong>
                  <div>₹{cheese.price}</div>
                </button>
              ))}
            </div>
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep(2)}>
                &larr; Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedCheese}
                onClick={() => setStep(4)}
              >
                Next: Choose Vegetables &rarr;
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h2>Step 4: Choose Vegetables (multiple select)</h2>
            <div className="option-grid">
              {options.vegetables.map((veg) => {
                const active = selectedVegetables.some((v) => v._id === veg._id);
                return (
                  <button
                    key={veg._id}
                    type="button"
                    className={`option-card ${active ? "selected" : ""}`}
                    onClick={() => toggleVegetable(veg)}
                  >
                    <strong>{veg.name}</strong>
                    <div>+ ₹{veg.price}</div>
                  </button>
                );
              })}
            </div>

            <div className="field" style={{ maxWidth: "160px", marginBottom: "1.25rem" }}>
              <label htmlFor="pizzaQty">Quantity</label>
              <input
                id="pizzaQty"
                type="number"
                min="1"
                max="10"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              />
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
              }}
            >
              <button type="button" className="btn btn-outline" onClick={() => setStep(3)}>
                &larr; Back
              </button>
              <strong>Estimated Total: ₹{calculateTotal()}</strong>
              <button type="button" className="btn btn-primary" onClick={handleProceedToSummary}>
                Review Order Summary &rarr;
              </button>
            </div>
          </div>
        )}
        </div>

        <aside className="card pizza-preview-card" aria-label="Live Pizza Preview">
          <h3 style={{ marginTop: 0 }}>Live Pizza Preview</h3>
          <svg viewBox="0 0 220 220" width="180" height="180" role="img" aria-label="Custom pizza illustration">
            <circle cx="110" cy="110" r="98" fill={selectedBase ? "#deb170" : "#efe5d8"} stroke="#c08d47" strokeWidth="6" />
            <circle
              cx="110"
              cy="110"
              r="82"
              fill={
                selectedSauce?.name?.includes("Pesto")
                  ? "#4d7c3f"
                  : selectedSauce?.name?.includes("Alfredo")
                  ? "#f3ead3"
                  : selectedSauce?.name?.includes("BBQ")
                  ? "#7c2d12"
                  : selectedSauce
                  ? "#c83b2b"
                  : "#f8f4ee"
              }
            />
            {selectedCheese && (
              <circle cx="110" cy="110" r="74" fill="#fde68a" opacity="0.82" />
            )}
            {selectedVegetables.map((veg, idx) => {
              const positions = [
                [80, 82],
                [136, 78],
                [146, 126],
                [108, 148],
                [72, 124],
                [112, 96],
              ];
              const [cx, cy] = positions[idx % positions.length];
              return <circle key={veg._id} cx={cx} cy={cy} r="9" fill="#15803d" stroke="#fff" strokeWidth="2" />;
            })}
          </svg>
          <div style={{ textAlign: "left", fontSize: "0.88rem", color: "#655a52", marginTop: "0.75rem" }}>
            <p style={{ margin: "0.25rem 0" }}><strong>Base:</strong> {selectedBase?.name || "Not selected"}</p>
            <p style={{ margin: "0.25rem 0" }}><strong>Sauce:</strong> {selectedSauce?.name || "Not selected"}</p>
            <p style={{ margin: "0.25rem 0" }}><strong>Cheese:</strong> {selectedCheese?.name || "Not selected"}</p>
            <p style={{ margin: "0.25rem 0" }}>
              <strong>Vegetables:</strong>{" "}
              {selectedVegetables.length ? selectedVegetables.map((v) => v.name).join(", ") : "None"}
            </p>
            <p style={{ margin: "0.65rem 0 0", color: "#1f1916", fontSize: "1.05rem" }}>
              <strong>Total: ₹{calculateTotal()}</strong>
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
