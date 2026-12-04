require("dotenv").config();
const fs = require("fs");
const path = require("path");
const http = require("http");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const connectDatabase = require("./config/db");
const { enableLocalFallback } = require("./services/dataStore");
const { startStockMonitor } = require("./jobs/stockMonitor");
const authRoutes = require("./routes/authRoutes");
const pizzaRoutes = require("./routes/pizzaRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5000",
  "http://127.0.0.1:5000",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());

const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ["GET", "POST", "PATCH"] },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-jwt-secret-change-me");
    socket.user = decoded;
  } catch {
    // Allow connection without room join if token is expired
  }
  return next();
});

io.on("connection", (socket) => {
  if (socket.user?.role === "admin") {
    socket.join("admins");
  } else if (socket.user?.userId) {
    socket.join(`user:${socket.user.userId}`);
  }
});

app.set("io", io);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "PizzaCraft API" });
});

app.use("/api/auth", authRoutes);
app.use("/api/pizzas", pizzaRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);

// Serve built React SPA when frontend/dist exists (single-origin preview on port 5000)
const frontendDist = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();
  } catch (err) {
    console.warn(`MongoDB unavailable (${err.message}). Switching to local JSON store.`);
    await enableLocalFallback();
  }

  startStockMonitor();
  server.listen(PORT, () => {
    console.log(`PizzaCraft server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
