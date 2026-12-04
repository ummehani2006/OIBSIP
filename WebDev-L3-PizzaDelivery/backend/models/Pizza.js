const mongoose = require("mongoose");

const pizzaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ["Classic", "Gourmet", "Spicy", "Vegetarian"],
      default: "Classic",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    defaultBase: {
      type: String,
      required: true,
    },
    defaultSauce: {
      type: String,
      required: true,
    },
    defaultCheese: {
      type: String,
      required: true,
    },
    defaultVegetables: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Pizza", pizzaSchema);
