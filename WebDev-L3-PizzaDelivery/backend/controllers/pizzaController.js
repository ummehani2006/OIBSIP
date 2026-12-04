const { dataStore } = require("../services/dataStore");

async function getMenuAndBuilderOptions(req, res) {
  try {
    const [pizzas, ingredients] = await Promise.all([
      dataStore.listPizzas(),
      dataStore.listInventory(true),
    ]);

    const builderOptions = {
      bases: ingredients.filter((item) => item.category === "base"),
      sauces: ingredients.filter((item) => item.category === "sauce"),
      cheeses: ingredients.filter((item) => item.category === "cheese"),
      vegetables: ingredients.filter((item) => item.category === "vegetable"),
    };

    return res.json({ pizzas, builderOptions });
  } catch (err) {
    return res.status(500).json({ message: "Failed to load menu.", error: err.message });
  }
}

module.exports = { getMenuAndBuilderOptions };
