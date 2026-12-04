const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Pizza = require("../models/Pizza");
const InventoryItem = require("../models/InventoryItem");
const Order = require("../models/Order");

const LOCAL_DB_PATH = path.join(__dirname, "..", "data", "local-db.json");

let useLocalFallback = false;

const INITIAL_INVENTORY = [
  { name: "Classic Hand-Tossed", category: "base", price: 120, stock: 55, unit: "units" },
  { name: "Thin Crispy Crust", category: "base", price: 130, stock: 48, unit: "units" },
  { name: "Cheese Burst", category: "base", price: 180, stock: 40, unit: "units" },
  { name: "Whole Wheat Artisan", category: "base", price: 145, stock: 35, unit: "units" },
  { name: "Gluten-Free Cauliflower", category: "base", price: 190, stock: 30, unit: "units" },

  { name: "San Marzano Marinara", category: "sauce", price: 40, stock: 60, unit: "units" },
  { name: "Basil Pesto", category: "sauce", price: 55, stock: 45, unit: "units" },
  { name: "Smoky Chipotle BBQ", category: "sauce", price: 50, stock: 42, unit: "units" },
  { name: "Roasted Garlic Alfredo", category: "sauce", price: 60, stock: 38, unit: "units" },
  { name: "Spicy Arrabbiata", category: "sauce", price: 45, stock: 50, unit: "units" },

  { name: "Fresh Buffalo Mozzarella", category: "cheese", price: 70, stock: 65, unit: "units" },
  { name: "Aged Cheddar Blend", category: "cheese", price: 65, stock: 50, unit: "units" },
  { name: "Smoked Gouda", category: "cheese", price: 85, stock: 35, unit: "units" },
  { name: "Vegan Cashew Mozzarella", category: "cheese", price: 95, stock: 30, unit: "units" },

  { name: "Bell Peppers", category: "vegetable", price: 25, stock: 70, unit: "units" },
  { name: "Red Onions", category: "vegetable", price: 20, stock: 75, unit: "units" },
  { name: "Cremini Mushrooms", category: "vegetable", price: 35, stock: 55, unit: "units" },
  { name: "Black Olives", category: "vegetable", price: 30, stock: 60, unit: "units" },
  { name: "Baby Spinach", category: "vegetable", price: 30, stock: 45, unit: "units" },
  { name: "Jalapenos", category: "vegetable", price: 25, stock: 50, unit: "units" },
];

const INITIAL_PIZZAS = [
  {
    name: "Margherita Royale",
    description: "San Marzano marinara, buffalo mozzarella, and crisp garden basil.",
    category: "Classic",
    price: 299,
    defaultBase: "Classic Hand-Tossed",
    defaultSauce: "San Marzano Marinara",
    defaultCheese: "Fresh Buffalo Mozzarella",
    defaultVegetables: ["Baby Spinach"],
  },
  {
    name: "Pesto Primavera",
    description: "Fragrant basil pesto topped with bell peppers, olives, and spinach.",
    category: "Vegetarian",
    price: 349,
    defaultBase: "Whole Wheat Artisan",
    defaultSauce: "Basil Pesto",
    defaultCheese: "Fresh Buffalo Mozzarella",
    defaultVegetables: ["Bell Peppers", "Black Olives", "Baby Spinach"],
  },
  {
    name: "Smoky BBQ Farmhouse",
    description: "Chipotle BBQ glaze with red onions, mushrooms, and aged cheddar.",
    category: "Gourmet",
    price: 389,
    defaultBase: "Cheese Burst",
    defaultSauce: "Smoky Chipotle BBQ",
    defaultCheese: "Aged Cheddar Blend",
    defaultVegetables: ["Red Onions", "Cremini Mushrooms", "Bell Peppers"],
  },
  {
    name: "Firecracker Arrabbiata",
    description: "Zesty chili tomato sauce, jalapenos, red onions, and smoked gouda.",
    category: "Spicy",
    price: 369,
    defaultBase: "Thin Crispy Crust",
    defaultSauce: "Spicy Arrabbiata",
    defaultCheese: "Smoked Gouda",
    defaultVegetables: ["Jalapenos", "Red Onions"],
  },
];

function genId() {
  return crypto.randomBytes(12).toString("hex");
}

function readLocalDb() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf8"));
}

function writeLocalDb(db) {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2));
}

async function enableLocalFallback() {
  useLocalFallback = true;
  if (!readLocalDb()) {
    const adminEmail = (process.env.ADMIN_EMAIL || "admin@pizzacraft.local").toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || "AdminStrongPass123!";
    const adminHash = await bcrypt.hash(adminPassword, 10);
    const demoUserHash = await bcrypt.hash("UserPass123!", 10);

    const db = {
      users: [
        {
          _id: genId(),
          name: "PizzaCraft Admin",
          email: adminEmail,
          passwordHash: adminHash,
          role: "admin",
          isVerified: true,
          verificationToken: null,
          verificationTokenExpires: null,
          resetPasswordToken: null,
          resetPasswordExpires: null,
          createdAt: new Date().toISOString(),
        },
        {
          _id: genId(),
          name: "Demo Customer",
          email: "user@pizzacraft.local",
          passwordHash: demoUserHash,
          role: "user",
          isVerified: true,
          verificationToken: null,
          verificationTokenExpires: null,
          resetPasswordToken: null,
          resetPasswordExpires: null,
          createdAt: new Date().toISOString(),
        },
      ],
      inventory: INITIAL_INVENTORY.map((item) => ({
        _id: genId(),
        ...item,
        lowStockAlertSent: false,
      })),
      pizzas: INITIAL_PIZZAS.map((pizza) => ({
        _id: genId(),
        ...pizza,
      })),
      orders: [],
    };
    writeLocalDb(db);
    console.log("Local JSON store initialized and seeded.");
  }
}

const dataStore = {
  isLocalFallback: () => useLocalFallback,

  async findUserByEmail(email, role = null) {
    const normalized = email.trim().toLowerCase();
    if (!useLocalFallback) {
      const query = role ? { email: normalized, role } : { email: normalized };
      return User.findOne(query);
    }
    const db = readLocalDb();
    return (
      db.users.find(
        (u) => u.email === normalized && (role === null || u.role === role)
      ) || null
    );
  },

  async findUserById(id) {
    if (!useLocalFallback) {
      return User.findById(id).select("-passwordHash");
    }
    const db = readLocalDb();
    const user = db.users.find((u) => u._id === id);
    if (!user) return null;
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  },

  async findUserByVerificationToken(token) {
    if (!useLocalFallback) {
      return User.findOne({
        verificationToken: token,
        verificationTokenExpires: { $gt: new Date() },
      });
    }
    const db = readLocalDb();
    const now = Date.now();
    return (
      db.users.find(
        (u) =>
          u.verificationToken === token &&
          u.verificationTokenExpires &&
          new Date(u.verificationTokenExpires).getTime() > now
      ) || null
    );
  },

  async findUserByResetToken(token) {
    if (!useLocalFallback) {
      return User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: new Date() },
      });
    }
    const db = readLocalDb();
    const now = Date.now();
    return (
      db.users.find(
        (u) =>
          u.resetPasswordToken === token &&
          u.resetPasswordExpires &&
          new Date(u.resetPasswordExpires).getTime() > now
      ) || null
    );
  },

  async createUser(data) {
    if (!useLocalFallback) {
      return User.create(data);
    }
    const db = readLocalDb();
    const created = {
      _id: genId(),
      ...data,
      verificationTokenExpires: data.verificationTokenExpires
        ? new Date(data.verificationTokenExpires).toISOString()
        : null,
      resetPasswordExpires: null,
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    writeLocalDb(db);
    return created;
  },

  async updateUser(id, patch) {
    if (!useLocalFallback) {
      return User.findByIdAndUpdate(id, patch, { new: true });
    }
    const db = readLocalDb();
    const idx = db.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    db.users[idx] = { ...db.users[idx], ...patch };
    writeLocalDb(db);
    return db.users[idx];
  },

  async listPizzas() {
    if (!useLocalFallback) {
      return Pizza.find().sort({ price: 1 });
    }
    const db = readLocalDb();
    return [...db.pizzas].sort((a, b) => a.price - b.price);
  },

  async listInventory(inStockOnly = false) {
    if (!useLocalFallback) {
      const query = inStockOnly ? { stock: { $gt: 0 } } : {};
      return InventoryItem.find(query).sort({ category: 1, name: 1 });
    }
    const db = readLocalDb();
    const list = inStockOnly ? db.inventory.filter((i) => i.stock > 0) : db.inventory;
    return [...list].sort(
      (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)
    );
  },

  async findInventoryById(id) {
    if (!useLocalFallback) {
      return InventoryItem.findById(id);
    }
    const db = readLocalDb();
    return db.inventory.find((i) => i._id === id) || null;
  },

  async findInventoryByCategoryAndName(category, name) {
    if (!useLocalFallback) {
      return InventoryItem.findOne({ category, name });
    }
    const db = readLocalDb();
    return db.inventory.find((i) => i.category === category && i.name === name) || null;
  },

  async updateInventoryItem(id, patch) {
    if (!useLocalFallback) {
      return InventoryItem.findByIdAndUpdate(id, patch, { new: true });
    }
    const db = readLocalDb();
    const idx = db.inventory.findIndex((i) => i._id === id);
    if (idx === -1) return null;
    db.inventory[idx] = { ...db.inventory[idx], ...patch };
    writeLocalDb(db);
    return db.inventory[idx];
  },

  async decrementInventory(category, name, qty) {
    if (!useLocalFallback) {
      return InventoryItem.findOneAndUpdate(
        { category, name, stock: { $gte: qty } },
        { $inc: { stock: -qty } }
      );
    }
    const db = readLocalDb();
    const item = db.inventory.find((i) => i.category === category && i.name === name && i.stock >= qty);
    if (item) {
      item.stock -= qty;
      writeLocalDb(db);
    }
    return item || null;
  },

  async findLowStockItems(threshold) {
    if (!useLocalFallback) {
      return InventoryItem.find({
        stock: { $lt: threshold },
        lowStockAlertSent: false,
      }).sort({ category: 1, name: 1 });
    }
    const db = readLocalDb();
    return db.inventory
      .filter((i) => i.stock < threshold && !i.lowStockAlertSent)
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
  },

  async markLowStockAlertSent(ids) {
    if (!useLocalFallback) {
      return InventoryItem.updateMany(
        { _id: { $in: ids } },
        { $set: { lowStockAlertSent: true } }
      );
    }
    const db = readLocalDb();
    const idSet = new Set(ids.map(String));
    db.inventory.forEach((item) => {
      if (idSet.has(String(item._id))) item.lowStockAlertSent = true;
    });
    writeLocalDb(db);
  },

  async createOrder(data) {
    if (!useLocalFallback) {
      return Order.create(data);
    }
    const db = readLocalDb();
    const created = {
      _id: genId(),
      ...data,
      user: String(data.user),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.orders.push(created);
    writeLocalDb(db);
    return created;
  },

  async findOrderByIdAndUser(orderId, userId) {
    if (!useLocalFallback) {
      return Order.findOne({ _id: orderId, user: userId });
    }
    const db = readLocalDb();
    return db.orders.find((o) => o._id === orderId && String(o.user) === String(userId)) || null;
  },

  async updateOrder(id, patch) {
    if (!useLocalFallback) {
      return Order.findByIdAndUpdate(id, patch, { new: true }).populate("user", "name email");
    }
    const db = readLocalDb();
    const idx = db.orders.findIndex((o) => o._id === id);
    if (idx === -1) return null;
    db.orders[idx] = { ...db.orders[idx], ...patch, updatedAt: new Date().toISOString() };
    writeLocalDb(db);
    const order = db.orders[idx];
    const u = db.users.find((usr) => usr._id === String(order.user));
    return {
      ...order,
      user: u ? { _id: u._id, name: u.name, email: u.email } : order.user,
    };
  },

  async listUserPaidOrders(userId) {
    if (!useLocalFallback) {
      return Order.find({ user: userId, paymentStatus: "Paid" }).sort({ createdAt: -1 });
    }
    const db = readLocalDb();
    return db.orders
      .filter((o) => String(o.user) === String(userId) && o.paymentStatus === "Paid")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async listAllPaidOrders() {
    if (!useLocalFallback) {
      return Order.find({ paymentStatus: "Paid" })
        .populate("user", "name email")
        .sort({ createdAt: -1 });
    }
    const db = readLocalDb();
    return db.orders
      .filter((o) => o.paymentStatus === "Paid")
      .map((o) => {
        const u = db.users.find((usr) => usr._id === String(o.user));
        return {
          ...o,
          user: u ? { _id: u._id, name: u.name, email: u.email } : o.user,
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
};

module.exports = { dataStore, enableLocalFallback };
