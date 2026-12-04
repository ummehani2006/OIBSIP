const mongoose = require("mongoose");

async function connectDatabase() {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/oibsip_pizza_delivery";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}

module.exports = connectDatabase;
