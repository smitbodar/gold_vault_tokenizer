const express = require("express");
const { readPortfolio } = require("../lib/chain");
const { fetchGoldSpotPrice } = require("../lib/priceService");

const router = express.Router();

router.get("/:address", async (req, res, next) => {
  try {
    const [portfolio, market] = await Promise.all([readPortfolio(req.params.address), fetchGoldSpotPrice()]);

    res.json({
      market,
      portfolio
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

