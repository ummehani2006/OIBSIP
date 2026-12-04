const ABSOLUTE_ZERO_C = -273.15;
const ABSOLUTE_ZERO_F = -459.67;
const ABSOLUTE_ZERO_K = 0;

const UNIT_SYMBOLS = {
  C: "°C",
  F: "°F",
  K: "K",
};

const form = document.getElementById("converterForm");
const tempInput = document.getElementById("tempInput");
const toUnitSelect = document.getElementById("toUnit");
const swapBtn = document.getElementById("swapBtn");
const inputError = document.getElementById("inputError");
const primaryOutput = document.getElementById("primaryOutput");
const celsiusOut = document.getElementById("celsiusOut");
const fahrenheitOut = document.getElementById("fahrenheitOut");
const kelvinOut = document.getElementById("kelvinOut");
const thermalFill = document.getElementById("thermalFill");
const thermalState = document.getElementById("thermalState");

function getSelectedFromUnit() {
  const checked = document.querySelector('input[name="fromUnit"]:checked');
  return checked ? checked.value : "C";
}

function formatTemp(value) {
  const rounded = Number(value.toFixed(2));
  return Object.is(rounded, -0) ? "0" : rounded.toString();
}

function toCelsius(value, unit) {
  if (unit === "C") return value;
  if (unit === "F") return ((value - 32) * 5) / 9;
  return value - 273.15;
}

function fromCelsius(celsius) {
  return {
    C: celsius,
    F: (celsius * 9) / 5 + 32,
    K: celsius + 273.15,
  };
}

function clearResults() {
  primaryOutput.textContent = "--";
  celsiusOut.textContent = "-- °C";
  fahrenheitOut.textContent = "-- °F";
  kelvinOut.textContent = "-- K";
  thermalFill.style.width = "0%";
  thermalState.textContent = "Enter a value to inspect scale";
}

function updateThermalMeter(celsius) {
  const clamped = Math.max(-50, Math.min(120, celsius));
  const pct = Math.round(((clamped + 50) / 170) * 100);
  thermalFill.style.width = `${Math.max(6, pct)}%`;

  if (celsius < 0) {
    thermalFill.style.backgroundColor = "#0ea5e9";
    thermalState.textContent = "Below Freezing";
  } else if (celsius < 18) {
    thermalFill.style.backgroundColor = "#06b6d4";
    thermalState.textContent = "Cool Range";
  } else if (celsius < 32) {
    thermalFill.style.backgroundColor = "#10b981";
    thermalState.textContent = "Comfortable / Mild";
  } else if (celsius < 60) {
    thermalFill.style.backgroundColor = "#f59e0b";
    thermalState.textContent = "Warm / Hot";
  } else {
    thermalFill.style.backgroundColor = "#ef4444";
    thermalState.textContent = "High Heat";
  }
}

function showError(message) {
  inputError.textContent = message;
  tempInput.classList.add("has-error");
  clearResults();
}

function clearError() {
  inputError.textContent = "";
  tempInput.classList.remove("has-error");
}

function validateAndConvert() {
  const raw = tempInput.value.trim();

  if (raw === "") {
    showError("Please enter a temperature value.");
    return;
  }

  // Strict numeric check so partial strings like "12abc" are rejected
  const validNumberPattern = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;
  if (!validNumberPattern.test(raw)) {
    showError("Invalid input: please enter a valid numeric value.");
    return;
  }

  const numericValue = Number(raw);
  const fromUnit = getSelectedFromUnit();
  const toUnit = toUnitSelect.value;

  if (fromUnit === "C" && numericValue < ABSOLUTE_ZERO_C) {
    showError("Temperature cannot be below absolute zero (-273.15 °C).");
    return;
  }
  if (fromUnit === "F" && numericValue < ABSOLUTE_ZERO_F) {
    showError("Temperature cannot be below absolute zero (-459.67 °F).");
    return;
  }
  if (fromUnit === "K" && numericValue < ABSOLUTE_ZERO_K) {
    showError("Kelvin temperature cannot be below absolute zero (0 K).");
    return;
  }

  clearError();

  const celsius = toCelsius(numericValue, fromUnit);
  const converted = fromCelsius(celsius);

  primaryOutput.textContent = `${formatTemp(converted[toUnit])} ${UNIT_SYMBOLS[toUnit]}`;
  celsiusOut.textContent = `${formatTemp(converted.C)} °C`;
  fahrenheitOut.textContent = `${formatTemp(converted.F)} °F`;
  kelvinOut.textContent = `${formatTemp(converted.K)} K`;
  updateThermalMeter(celsius);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  validateAndConvert();
});

tempInput.addEventListener("input", () => {
  if (tempInput.value.trim() === "") {
    clearError();
    clearResults();
    return;
  }
  validateAndConvert();
});

document.querySelectorAll('input[name="fromUnit"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    if (tempInput.value.trim() !== "") {
      validateAndConvert();
    }
  });
});

toUnitSelect.addEventListener("change", () => {
  if (tempInput.value.trim() !== "") {
    validateAndConvert();
  }
});

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const unit = btn.dataset.unit;
    const targetRadio = document.querySelector(`input[name="fromUnit"][value="${unit}"]`);
    if (targetRadio) targetRadio.checked = true;
    toUnitSelect.value = unit === "C" ? "F" : "C";
    tempInput.value = btn.dataset.preset;
    validateAndConvert();
  });
});

swapBtn.addEventListener("click", () => {
  const currentFrom = getSelectedFromUnit();
  const currentTo = toUnitSelect.value;

  const targetRadio = document.querySelector(`input[name="fromUnit"][value="${currentTo}"]`);
  if (targetRadio) {
    targetRadio.checked = true;
  }
  toUnitSelect.value = currentFrom;

  if (tempInput.value.trim() !== "") {
    validateAndConvert();
  }
});

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const unit = btn.dataset.unit;
    const targetRadio = document.querySelector(`input[name="fromUnit"][value="${unit}"]`);
    if (targetRadio) targetRadio.checked = true;
    toUnitSelect.value = unit === "C" ? "F" : "C";
    tempInput.value = btn.dataset.preset;
    validateAndConvert();
  });
});
