const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

// Serve the frontend (public folder) from backend
app.use(express.static(path.join(__dirname, "../public")));

mongoose.connect("mongodb://npavankumarnvn_db_user:bHMeDhbuRxLyTmRb@ac-4vdsr2j-shard-00-00.gh3ulyx.mongodb.net:27017,ac-4vdsr2j-shard-00-01.gh3ulyx.mongodb.net:27017,ac-4vdsr2j-shard-00-02.gh3ulyx.mongodb.net:27017/test?ssl=true&replicaSet=atlas-kcvp0h-shard-0&authSource=admin&appName=Cluster0")
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log("MongoDB connection error:", err));

const DataSchema = new mongoose.Schema({
  vehicle_id: String,
  battery: Number,
  lat: Number,
  lon: Number,
  time: { type: Date, default: Date.now }
});

const Data = mongoose.model("Data", DataSchema);

// POST /data — save incoming telemetry from microcontroller
app.post("/data", async (req, res) => {
  try {
    const newData = new Data(req.body);
    await newData.save();
    res.json({ success: true, message: "Data saved" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /data — return latest telemetry record
app.get("/data", async (req, res) => {
  try {
    const latest = await Data.find().sort({ time: -1 }).limit(1);
    res.json(latest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback: serve index.html for all non-API routes
app.get("/{*path}", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(3000, () => {
  console.log("Server running on port 3000 — http://localhost:3000");
});
