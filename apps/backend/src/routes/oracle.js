const express = require("express");
const config = require("../config");
const { syncOraclePrice } = require("../lib/chain");

const router = express.Router();

router.post("/sync", async (req, res, next) => {
  try {
    const providedKey = req.header("x-oracle-sync-key");
    if (!config.oracleSyncKey || providedKey !== config.oracleSyncKey) {
      return res.status(401).json({
        error: "Unauthorized"
      });
    }

    const result = await syncOraclePrice();
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

