const cron = require("node-cron");
const { dataStore } = require("../services/dataStore");
const { sendEmail } = require("../utils/mailer");

async function checkLowStockAndNotify() {
  const threshold = Number(process.env.LOW_STOCK_THRESHOLD || 20);
  const adminEmail = process.env.ADMIN_EMAIL || "admin@pizzacraft.local";

  const lowItems = await dataStore.findLowStockItems(threshold);
  if (lowItems.length === 0) {
    return;
  }

  const lines = lowItems.map(
    (item) => `- [${item.category.toUpperCase()}] ${item.name}: ${item.stock} ${item.unit} remaining`
  );

  await sendEmail({
    to: adminEmail,
    subject: `[PizzaCraft Inventory Alert] ${lowItems.length} item(s) below ${threshold} units`,
    text: `The following inventory items have fallen below the threshold of ${threshold} units:\n\n${lines.join("\n")}\n\nPlease restock via the Admin Dashboard.`,
    html: `
      <h2>Low Stock Alert (Threshold: ${threshold} units)</h2>
      <p>The following inventory items require restocking:</p>
      <ul>
        ${lowItems
          .map(
            (item) =>
              `<li><strong>${item.name}</strong> (${item.category}): <b>${item.stock}</b> ${item.unit} remaining</li>`
          )
          .join("")}
      </ul>
    `,
  });

  const ids = lowItems.map((item) => item._id);
  await dataStore.markLowStockAlertSent(ids);
}

function startStockMonitor() {
  const schedule = process.env.STOCK_CRON_SCHEDULE || "*/5 * * * *";
  cron.schedule(schedule, async () => {
    try {
      await checkLowStockAndNotify();
    } catch (err) {
      console.error("Stock monitor cron error:", err.message);
    }
  });
  console.log(`Inventory stock monitor scheduled (${schedule})`);
}

module.exports = { startStockMonitor, checkLowStockAndNotify };
