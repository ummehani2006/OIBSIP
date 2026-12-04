// Calculator implementation using explicit tokenization and operator precedence (no eval)

const historyLine = document.getElementById("historyLine");
const expressionDisplay = document.getElementById("expressionDisplay");
const resultDisplay = document.getElementById("resultDisplay");

const DISPLAY_OPERATORS = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
};

let tokens = ["0"];
let justEvaluated = false;
let hasError = false;

function isOperator(token) {
  return token === "+" || token === "-" || token === "*" || token === "/";
}

function formatNumber(num) {
  if (!Number.isFinite(num)) return "Error";
  const cleaned = Number(num.toPrecision(12));
  return Object.is(cleaned, -0) ? "0" : cleaned.toString();
}

function formatExpression(tokenList) {
  return tokenList
    .map((tok) => (isOperator(tok) ? ` ${DISPLAY_OPERATORS[tok]} ` : tok))
    .join("");
}

function evaluateTokens(tokenList) {
  const work = [...tokenList];
  if (work.length === 0) return { ok: true, value: 0 };

  if (isOperator(work[work.length - 1])) {
    work.pop();
  }
  if (work.length === 0) return { ok: true, value: 0 };

  const numbers = work.map((tok) => (isOperator(tok) ? tok : parseFloat(tok)));

  // First pass: multiplication and division (left to right)
  const highPrec = [numbers[0]];
  for (let i = 1; i < numbers.length; i += 2) {
    const op = numbers[i];
    const rhs = numbers[i + 1];

    if (op === "*" || op === "/") {
      const lhs = highPrec.pop();
      if (op === "/" && rhs === 0) {
        return { ok: false, error: "Cannot divide by 0" };
      }
      highPrec.push(op === "*" ? lhs * rhs : lhs / rhs);
    } else {
      highPrec.push(op, rhs);
    }
  }

  // Second pass: addition and subtraction (left to right)
  let total = highPrec[0];
  for (let i = 1; i < highPrec.length; i += 2) {
    const op = highPrec[i];
    const rhs = highPrec[i + 1];
    switch (op) {
      case "+":
        total += rhs;
        break;
      case "-":
        total -= rhs;
        break;
      default:
        break;
    }
  }

  return { ok: true, value: total };
}

function render(customResultText = null) {
  resultDisplay.classList.toggle("is-error", hasError);
  expressionDisplay.textContent = formatExpression(tokens);

  if (customResultText !== null) {
    resultDisplay.textContent = customResultText;
    return;
  }

  if (hasError) {
    resultDisplay.textContent = "Cannot divide by 0";
    return;
  }

  const last = tokens[tokens.length - 1];
  if (!isOperator(last) && tokens.length === 1) {
    resultDisplay.textContent = last;
    return;
  }

  const preview = evaluateTokens(tokens);
  resultDisplay.textContent = preview.ok ? formatNumber(preview.value) : preview.error;
}

function clearAll() {
  tokens = ["0"];
  justEvaluated = false;
  hasError = false;
  render("0");
}

function handleDigit(digit) {
  if (hasError) {
    clearAll();
  }

  if (justEvaluated) {
    tokens = [digit];
    justEvaluated = false;
    render();
    return;
  }

  const last = tokens[tokens.length - 1];
  if (isOperator(last)) {
    tokens.push(digit);
  } else if (last === "0") {
    tokens[tokens.length - 1] = digit;
  } else {
    tokens[tokens.length - 1] = last + digit;
  }

  render();
}

function handleDecimal() {
  if (hasError) {
    clearAll();
  }

  if (justEvaluated) {
    tokens = ["0."];
    justEvaluated = false;
    render();
    return;
  }

  const last = tokens[tokens.length - 1];
  if (isOperator(last)) {
    tokens.push("0.");
  } else if (!last.includes(".")) {
    tokens[tokens.length - 1] = `${last}.`;
  }

  render();
}

function handleOperator(op) {
  if (hasError) {
    clearAll();
  }

  justEvaluated = false;
  const last = tokens[tokens.length - 1];

  if (isOperator(last)) {
    tokens[tokens.length - 1] = op;
  } else {
    if (last.endsWith(".")) {
      tokens[tokens.length - 1] = last.slice(0, -1);
    }
    tokens.push(op);
  }

  render();
}

function handleBackspace() {
  if (hasError || justEvaluated) {
    clearAll();
    return;
  }

  const last = tokens[tokens.length - 1];
  if (isOperator(last)) {
    tokens.pop();
  } else if (last.length > 1) {
    tokens[tokens.length - 1] = last.slice(0, -1);
  } else if (tokens.length > 1) {
    tokens.pop();
  } else {
    tokens = ["0"];
  }

  render();
}

function handleEquals() {
  if (hasError) {
    clearAll();
    return;
  }

  const evaluation = evaluateTokens(tokens);
  if (!evaluation.ok) {
    hasError = true;
    resultDisplay.classList.add("is-error");
    resultDisplay.textContent = evaluation.error;
    return;
  }

  const formatted = formatNumber(evaluation.value);
  const fullExpr = `${formatExpression(tokens)} =`;
  if (historyLine) {
    historyLine.textContent = `Prev: ${fullExpr} ${formatted}`;
  }
  expressionDisplay.textContent = fullExpr;
  resultDisplay.textContent = formatted;
  tokens = [formatted];
  justEvaluated = true;
}

// Attach click listeners to every calculator button (no inline onclick)
document.querySelectorAll("[data-num]").forEach((btn) => {
  btn.addEventListener("click", () => handleDigit(btn.dataset.num));
});

document.querySelectorAll("[data-decimal]").forEach((btn) => {
  btn.addEventListener("click", handleDecimal);
});

document.querySelectorAll("[data-op]").forEach((btn) => {
  btn.addEventListener("click", () => handleOperator(btn.dataset.op));
});

document.querySelector('[data-action="clear"]').addEventListener("click", clearAll);
document.querySelector('[data-action="backspace"]').addEventListener("click", handleBackspace);
document.querySelector('[data-action="equals"]').addEventListener("click", handleEquals);

// Full keyboard support
document.addEventListener("keydown", (event) => {
  const { key } = event;

  if (key >= "0" && key <= "9") {
    handleDigit(key);
  } else if (key === ".") {
    handleDecimal();
  } else if (key === "+" || key === "-" || key === "*" || key === "/") {
    event.preventDefault();
    handleOperator(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    handleEquals();
  } else if (key === "Backspace") {
    handleBackspace();
  } else if (key === "Escape" || key.toLowerCase() === "c") {
    clearAll();
  }
});

render("0");
