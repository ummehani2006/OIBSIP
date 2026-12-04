const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const clientError = document.getElementById("clientError");
const passwordInput = document.getElementById("password");
const ruleLength = document.getElementById("ruleLength");
const ruleDigit = document.getElementById("ruleDigit");
const strengthFill = document.getElementById("strengthFill");
const strengthLabel = document.getElementById("strengthLabel");

document.querySelectorAll("[data-toggle-target]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.toggleTarget);
    if (!input) return;
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    btn.textContent = isHidden ? "Hide" : "Show";
  });
});

function updateStrengthMeter(password) {
  if (!strengthFill || !strengthLabel) return;

  if (!password) {
    strengthFill.style.width = "0%";
    strengthLabel.textContent = "Enter a password";
    strengthLabel.style.color = "#475569";
    return;
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  if (score <= 1) {
    strengthFill.style.width = "28%";
    strengthFill.style.backgroundColor = "#dc2626";
    strengthLabel.textContent = "Weak";
    strengthLabel.style.color = "#dc2626";
  } else if (score === 2) {
    strengthFill.style.width = "58%";
    strengthFill.style.backgroundColor = "#d97706";
    strengthLabel.textContent = "Fair";
    strengthLabel.style.color = "#d97706";
  } else if (score === 3) {
    strengthFill.style.width = "82%";
    strengthFill.style.backgroundColor = "#2563eb";
    strengthLabel.textContent = "Good";
    strengthLabel.style.color = "#2563eb";
  } else {
    strengthFill.style.width = "100%";
    strengthFill.style.backgroundColor = "#047857";
    strengthLabel.textContent = "Strong";
    strengthLabel.style.color = "#047857";
  }
}

if (passwordInput && ruleLength && ruleDigit) {
  passwordInput.addEventListener("input", () => {
    const val = passwordInput.value;
    ruleLength.classList.toggle("is-met", val.length >= 8);
    ruleDigit.classList.toggle("is-met", /\d/.test(val));
    updateStrengthMeter(val);
  });
}

function showClientError(event, message) {
  event.preventDefault();
  if (clientError) {
    clientError.textContent = message;
  }
}

if (registerForm) {
  registerForm.addEventListener("submit", (event) => {
    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("password").value;

    if (!identifier || !password) {
      showClientError(event, "Username/email and password are required.");
      return;
    }

    if (password.length < 8) {
      showClientError(event, "Password must be at least 8 characters long.");
      return;
    }

    if (!/\d/.test(password)) {
      showClientError(event, "Password must contain at least 1 number.");
      return;
    }

    if (clientError) clientError.textContent = "";
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    const identifier = document.getElementById("identifier").value.trim();
    const password = document.getElementById("password").value;

    if (!identifier || !password) {
      showClientError(event, "Please fill in both username/email and password.");
      return;
    }

    if (clientError) clientError.textContent = "";
  });
}
