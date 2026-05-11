const config = require("../config");

const CACHE_TTL_MS = 60_000;

let cachedMarket = null;
let cacheExpiresAt = 0;
let inFlightFetch = null;
let lastSuccessfulMarket = null;

async function fetchGoldSpotPrice() {
  const now = Date.now();
  if (cachedMarket && now < cacheExpiresAt) {
    return cachedMarket;
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    try {
      const response = await fetch(config.goldApiUrl, {
        headers: {
          Accept: "application/json"
        }
      });

      if (!response.ok) {
        throw new Error(`Gold API responded with ${response.status}`);
      }

      const payload = await response.json();
      const spotPrice = Number(payload.price);

      if (!Number.isFinite(spotPrice) || spotPrice <= 0) {
        throw new Error("Gold API payload did not include a valid price");
      }

      cachedMarket = {
        source: "gold-api.com",
        spotUsdPerOunce: spotPrice,
        updatedAt: payload.updatedAt || payload.timestamp || new Date().toISOString(),
        raw: payload
      };
      lastSuccessfulMarket = cachedMarket;
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;

      return cachedMarket;
    } catch (error) {
      if (lastSuccessfulMarket) {
        cachedMarket = {
          ...lastSuccessfulMarket,
          source: "cached",
          raw: {
            ...lastSuccessfulMarket.raw,
            reason: error.message
          }
        };
        cacheExpiresAt = Date.now() + CACHE_TTL_MS;

        return cachedMarket;
      }

      cachedMarket = {
        source: "fallback",
        spotUsdPerOunce: config.fallbackGoldPrice,
        updatedAt: new Date().toISOString(),
        raw: {
          reason: error.message
        }
      };
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;

      return cachedMarket;
    } finally {
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}

module.exports = {
  fetchGoldSpotPrice
};
