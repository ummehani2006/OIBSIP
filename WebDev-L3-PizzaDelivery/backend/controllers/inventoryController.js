const { dataStore } = require("../services/dataStore");
const { checkLowStockAndNotify } = require("../jobs/stockMonitor");

async function getInventory(req, res) {
  try {
    const items = await dataStore.listInventory(false);
    return res.json({ items });
  } catch (err) {
    return res.status(500).json({ message: "Failed to fetch inventory.", error: err.message });
  }
}

async function updateInventoryStock(req, res) {
  try {
    const { id } = req.params;
    const { stock } = req.body;

    if (typeof stock !== "number" || stock < 0) {
      return res.status(400).json({ message: "Stock must be a non-negative number." });
    }

    const threshold = Number(process.env.LOW_STOCK_THRESHOLD || 20);
    const existing = await dataStore.findInventoryById(id);
    if (!existing) {
      return res.status(404).json({ message: "Inventory item not found." });
    }

    const nextStock = Math.floor(stock);
    const patch = { stock: nextStock };
    if (nextStock >= threshold) {
      patch.lowStockAlertSent = false;
    }

    const item = await dataStore.updateInventoryItem(id, patch);

    if (item.stock < threshold) {
      await checkLowStockAndNotify();
    }

    return res.json({ message: "Stock updated.", item });
  } catch (err) {
    return res.status(500).json({ message: "Stock update failed.", error: err.message });
  }
}

module.exports = { getInventory, updateInventoryStock };
