const express = require("express");
const cors = require("cors");
const config = require("./config");
const healthRoutes = require("./routes/health");
const marketRoutes = require("./routes/market");
const oracleRoutes = require("./routes/oracle");
const portfolioRoutes = require("./routes/portfolio");
const { syncOraclePrice } = require("./lib/chain");

const app = express();

app.use(
  cors({
    origin: config.corsOrigin
  })
);
app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/market", marketRoutes);
app.use("/api/oracle", oracleRoutes);
app.use("/api/portfolio", portfolioRoutes);

app.use((error, _req, res, _next) => {
  res.status(error.statusCode || 500).json({
    error: error.message || "Unexpected server error"
  });
});

// Automated oracle sync every 5 minutes
if (config.oracleRelayerPrivateKey) {
  setInterval(async () => {
    try {
      console.log("Auto-syncing oracle price...");
      await syncOraclePrice();
      console.log("Oracle price synced successfully");
    } catch (error) {
      console.error("Failed to auto-sync oracle price:", error.message);
    }
  }, 5 * 60 * 1000); // 5 minutes
}

app.listen(config.port, () => {
  console.log(`${config.appName} listening on port ${config.port}`);
  if (config.oracleRelayerPrivateKey) {
    console.log("Oracle auto-sync enabled (every 5 minutes)");
  }
});
