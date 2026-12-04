require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDatabase = require("./config/db");
const User = require("./models/User");
const InventoryItem = require("./models/InventoryItem");
const Pizza = require("./models/Pizza");

const INVENTORY_SEED = [
  // 5 Pizza Bases
  { name: "Classic Hand-Tossed", category: "base", price: 120, stock: 55 },
  { name: "Thin Crispy Crust", category: "base", price: 130, stock: 48 },
  { name: "Cheese Burst", category: "base", price: 180, stock: 40 },
  { name: "Whole Wheat Artisan", category: "base", price: 145, stock: 35 },
  { name: "Gluten-Free Cauliflower", category: "base", price: 190, stock: 30 },

  // 5 Sauces
  { name: "San Marzano Marinara", category: "sauce", price: 40, stock: 60 },
  { name: "Basil Pesto", category: "sauce", price: 55, stock: 45 },
  { name: "Smoky Chipotle BBQ", category: "sauce", price: 50, stock: 42 },
  { name: "Roasted Garlic Alfredo", category: "sauce", price: 60, stock: 38 },
  { name: "Spicy Arrabbiata", category: "sauce", price: 45, stock: 50 },

  // 4 Cheeses
  { name: "Fresh Buffalo Mozzarella", category: "cheese", price: 70, stock: 65 },
  { name: "Aged Cheddar Blend", category: "cheese", price: 65, stock: 50 },
  { name: "Smoked Gouda", category: "cheese", price: 85, stock: 35 },
  { name: "Vegan Cashew Mozzarella", category: "cheese", price: 95, stock: 30 },

  // 6 Vegetables
  { name: "Bell Peppers", category: "vegetable", price: 25, stock: 70 },
  { name: "Red Onions", category: "vegetable", price: 20, stock: 75 },
  { name: "Cremini Mushrooms", category: "vegetable", price: 35, stock: 55 },
  { name: "Black Olives", category: "vegetable", price: 30, stock: 60 },
  { name: "Baby Spinach", category: "vegetable", price: 30, stock: 45 },
  { name: "Jalapenos", category: "vegetable", price: 25, stock: 50 },
];

const PIZZA_SEED = [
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

async function seed() {
  await connectDatabase();

  for (const item of INVENTORY_SEED) {
    await InventoryItem.findOneAndUpdate(
      { name: item.name, category: item.category },
      item,
      { upsert: true, new: true }
    );
  }

  for (const pizza of PIZZA_SEED) {
    await Pizza.findOneAndUpdate({ name: pizza.name }, pizza, { upsert: true, new: true });
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@pizzacraft.local").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminStrongPass123!";
  const existingAdmin = await User.findOne({ email: adminEmail });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await User.create({
      name: "PizzaCraft Admin",
      email: adminEmail,
      passwordHash,
      role: "admin",
      isVerified: true,
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already present: ${adminEmail}`);
  }

  console.log("Database seeding complete.");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
