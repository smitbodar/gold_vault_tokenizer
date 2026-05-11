const express = require("express");
const config = require("../config");
const { readTradeQuote, readVaultSnapshot } = require("../lib/chain");
const { fetchGoldSpotPrice } = require("../lib/priceService");
const { serializeVaultSnapshot } = require("../lib/quoteEngine");

const router = express.Router();

function createVaultUnavailableError() {
  const error = new Error("Vault data is temporarily unavailable. Retrying on-chain snapshot...");
  error.statusCode = 503;
  return error;
}

router.get("/spot", async (_req, res, next) => {
  try {
    const market = await fetchGoldSpotPrice();
    const snapshot = await readVaultSnapshot();
    if (!snapshot) {
      throw createVaultUnavailableError();
    }

    res.json({
      market,
      vault: serializeVaultSnapshot(snapshot, {
        tokenName: config.tokenName,
        tokenSymbol: config.tokenSymbol
      })
    });
  } catch (error) {
    next(error);
  }
});

router.get("/quote", async (req, res, next) => {
  try {
    const { side = "buy", asset = "USDC", amount = "0" } = req.query;
    const normalizedAsset = String(asset).toUpperCase();
    const market = await fetchGoldSpotPrice();
    const snapshot = await readVaultSnapshot();
    if (!snapshot) {
      throw createVaultUnavailableError();
    }

    const onchainQuote = await readTradeQuote({
      side: String(side),
      asset: normalizedAsset,
      amount: String(amount),
      goldPriceUsdPerOunce: market.spotUsdPerOunce
    });
    if (!onchainQuote) {
      throw createVaultUnavailableError();
    }

    res.json({
      market,
      vault: serializeVaultSnapshot(snapshot, {
        tokenName: config.tokenName,
        tokenSymbol: config.tokenSymbol
      }),
      quote: onchainQuote
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
