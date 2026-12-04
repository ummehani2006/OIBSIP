const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { dataStore } = require("../services/dataStore");
const { sendEmail } = require("../utils/mailer");

function signToken(user) {
  const secret = process.env.JWT_SECRET || "dev-jwt-secret-change-me";
  return jwt.sign({ userId: user._id, role: user.role }, secret, {
    expiresIn: "7d",
  });
}

async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (password.length < 8 || !/\d/.test(password)) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and include at least 1 number.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await dataStore.findUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const verifyLink = `${clientUrl}/verify-email/${verificationToken}`;

    const user = await dataStore.createUser({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "user",
      isVerified: false,
      verificationToken,
      verificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await sendEmail({
      to: user.email,
      subject: "Verify your PizzaCraft account",
      text: `Hello ${user.name},\n\nPlease verify your email by visiting: ${verifyLink}\n`,
      html: `<p>Hello <strong>${user.name}</strong>,</p><p>Click below to verify your email:</p><p><a href="${verifyLink}">${verifyLink}</a></p>`,
    });

    return res.status(201).json({
      message: "Registration successful! Check your email for the verification link.",
      verificationTokenPreview: process.env.NODE_ENV !== "production" ? verificationToken : undefined,
    });
  } catch (err) {
    return res.status(500).json({ message: "Registration failed.", error: err.message });
  }
}

async function verifyEmail(req, res) {
  try {
    const { token } = req.params;
    const user = await dataStore.findUserByVerificationToken(token);

    if (!user) {
      return res.status(400).json({ message: "Verification link is invalid or expired." });
    }

    await dataStore.updateUser(user._id, {
      isVerified: true,
      verificationToken: null,
      verificationTokenExpires: null,
    });

    return res.json({ message: "Email verified successfully. You may now log in." });
  } catch (err) {
    return res.status(500).json({ message: "Verification error.", error: err.message });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await dataStore.findUserByEmail(email, "user");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        message: "Please verify your email address before logging in.",
      });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Login failed.", error: err.message });
  }
}

async function adminLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Admin email and password are required." });
    }

    const admin = await dataStore.findUserByEmail(email, "admin");
    if (!admin || !(await bcrypt.compare(password, admin.passwordHash))) {
      return res.status(401).json({ message: "Invalid administrator credentials." });
    }

    const token = signToken(admin);
    return res.json({
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: "Admin login failed.", error: err.message });
  }
}

async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await dataStore.findUserByEmail(email, "user");
    if (!user) {
      return res.json({
        message: "If an account exists for that email, a password reset link has been sent.",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    await dataStore.updateUser(user._id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetLink = `${clientUrl}/reset-password/${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: "Reset your PizzaCraft password",
      text: `Reset your password using this link (valid 1 hour): ${resetLink}`,
      html: `<p>Click below to reset your password (valid 1 hour):</p><p><a href="${resetLink}">${resetLink}</a></p>`,
    });

    return res.json({
      message: "If an account exists for that email, a password reset link has been sent.",
      resetTokenPreview: process.env.NODE_ENV !== "production" ? resetToken : undefined,
    });
  } catch (err) {
    return res.status(500).json({ message: "Could not process password reset.", error: err.message });
  }
}

async function resetPassword(req, res) {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8 || !/\d/.test(password)) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and include at least 1 number.",
      });
    }

    const user = await dataStore.findUserByResetToken(token);
    if (!user) {
      return res.status(400).json({ message: "Reset token is invalid or expired." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await dataStore.updateUser(user._id, {
      passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    return res.json({ message: "Password updated successfully. Please log in." });
  } catch (err) {
    return res.status(500).json({ message: "Password reset failed.", error: err.message });
  }
}

module.exports = {
  register,
  verifyEmail,
  login,
  adminLogin,
  forgotPassword,
  resetPassword,
};
