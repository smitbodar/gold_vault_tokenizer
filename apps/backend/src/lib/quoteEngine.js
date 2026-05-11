const { ethers } = require("ethers");

const PRICE_DECIMALS = 100000000n;
const SHARE_DECIMALS = 1000000000000000000n;
const TROY_OUNCE_GRAMS = 31103476800000000000n;

function goldPriceToOracleUnits(priceUsd) {
  const normalized = typeof priceUsd === "number" ? priceUsd.toFixed(8) : String(priceUsd);
  return ethers.parseUnits(normalized, 8);
}

function assetValuePerOunceUnits(goldPriceOracleUnits, assetDecimals) {
  return (goldPriceOracleUnits * 10n ** BigInt(assetDecimals)) / PRICE_DECIMALS;
}

function goldEquivalentFromAssetUnits(assetUnits, goldPriceUsdPerOunce, assetDecimals) {
  const oracleUnits = goldPriceToOracleUnits(goldPriceUsdPerOunce);
  const assetValuePerOunce = assetValuePerOunceUnits(oracleUnits, assetDecimals);

  if (assetValuePerOunce === 0n) {
    return 0n;
  }

  return (assetUnits * TROY_OUNCE_GRAMS) / assetValuePerOunce;
}

function previewDepositFromSnapshot(assetUnits, snapshot) {
  if (snapshot.totalSupplyUnits === 0n) {
    return (assetUnits * SHARE_DECIMALS) / snapshot.assetScale;
  }

  if (snapshot.totalAssetsUnits === 0n) {
    throw new Error("Vault share price is undefined until totalAssets is non-zero");
  }

  return (assetUnits * snapshot.totalSupplyUnits) / snapshot.totalAssetsUnits;
}

function previewRedeemFromSnapshot(shareUnits, snapshot) {
  if (snapshot.totalSupplyUnits === 0n) {
    return (shareUnits * snapshot.assetScale) / SHARE_DECIMALS;
  }

  return (shareUnits * snapshot.totalAssetsUnits) / snapshot.totalSupplyUnits;
}

function sharePriceFromSnapshot(snapshot) {
  return previewRedeemFromSnapshot(SHARE_DECIMALS, snapshot);
}

function impliedGoldClaimFromShares(snapshot, shareUnits) {
  if (snapshot.totalSupplyUnits === 0n || snapshot.totalGoldGramsUnits === 0n) {
    return 0n;
  }

  return (shareUnits * snapshot.totalGoldGramsUnits) / snapshot.totalSupplyUnits;
}

function impliedGoldPerShareFromSnapshot(snapshot) {
  return impliedGoldClaimFromShares(snapshot, SHARE_DECIMALS);
}

function normalizeCoverageRatioBps(coverageRatioBps, totalAssetsUnits = null, availableLiquidityUnits = null) {
  if (totalAssetsUnits === 0n) {
    return 10000n;
  }

  if (typeof coverageRatioBps === "bigint") {
    return coverageRatioBps > 1000000n ? 10000n : coverageRatioBps;
  }

  if (availableLiquidityUnits != null && totalAssetsUnits != null) {
    return (availableLiquidityUnits * 10000n) / totalAssetsUnits;
  }

  return 10000n;
}

function buildDemoVaultSnapshot({ goldPriceUsdPerOunce, assetDecimals, totalGoldGrams, totalShareSupply, availableLiquidityUsd }) {
  const assetScale = 10n ** BigInt(assetDecimals);
  const totalGoldGramsUnits = ethers.parseUnits(String(totalGoldGrams), 18);
  const totalSupplyUnits = ethers.parseUnits(String(totalShareSupply), 18);
  const oracleUnits = goldPriceToOracleUnits(goldPriceUsdPerOunce);
  const assetValuePerOunce = assetValuePerOunceUnits(oracleUnits, assetDecimals);

  const totalAssetsUnits =
    totalGoldGramsUnits === 0n ? 0n : (totalGoldGramsUnits * assetValuePerOunce) / TROY_OUNCE_GRAMS;
  const availableLiquidityUnits = availableLiquidityUsd
    ? ethers.parseUnits(String(availableLiquidityUsd), assetDecimals)
    : totalAssetsUnits;

  return {
    mode: "demo",
    pricingModel: "erc4626-dynamic",
    assetDecimals,
    assetScale,
    totalAssetsUnits,
    totalSupplyUnits,
    totalGoldGramsUnits,
    availableLiquidityUnits
  };
}

function serializeVaultSnapshot(snapshot, extras = {}) {
  const coverageRatioBps = normalizeCoverageRatioBps(
    snapshot.coverageRatioBps,
    snapshot.totalAssetsUnits,
    snapshot.availableLiquidityUnits
  );

  return {
    ...extras,
    pricingModel: snapshot.pricingModel,
    mode: snapshot.mode,
    sharePriceSource: snapshot.mode === "onchain" ? "onchain-vault" : "demo-snapshot",
    sharePriceUsd: Number(ethers.formatUnits(sharePriceFromSnapshot(snapshot), snapshot.assetDecimals)),
    totalAssetsUsd: Number(ethers.formatUnits(snapshot.totalAssetsUnits, snapshot.assetDecimals)),
    totalSupply: Number(ethers.formatUnits(snapshot.totalSupplyUnits, 18)),
    totalGoldGrams: Number(ethers.formatUnits(snapshot.totalGoldGramsUnits, 18)),
    availableLiquidityUsd: Number(ethers.formatUnits(snapshot.availableLiquidityUnits, snapshot.assetDecimals)),
    coverageRatioBps: Number(coverageRatioBps),
    impliedGoldPerShareGrams: Number(ethers.formatUnits(impliedGoldPerShareFromSnapshot(snapshot), 18))
  };
}

function buildResolvedQuote({ side, assetSymbol, assetUnits, shareUnits, snapshot, goldPriceUsdPerOunce }) {
  return {
    side,
    assetSymbol,
    assetAmount: ethers.formatUnits(assetUnits, snapshot.assetDecimals),
    shareAmount: ethers.formatUnits(shareUnits, 18),
    sharePriceUsd: Number(ethers.formatUnits(sharePriceFromSnapshot(snapshot), snapshot.assetDecimals)),
    goldEquivalentGrams: Number(
      ethers.formatUnits(goldEquivalentFromAssetUnits(assetUnits, goldPriceUsdPerOunce, snapshot.assetDecimals), 18)
    ),
    impliedGoldClaimGrams: Number(ethers.formatUnits(impliedGoldClaimFromShares(snapshot, shareUnits), 18)),
    pricingModel: snapshot.pricingModel,
    vaultMode: snapshot.mode,
    executionPath: assetSymbol === "USDT" ? "router" : "vault",
    goldPriceUsdPerOunce
  };
}

function buildQuoteFromSnapshot({ side, assetSymbol, amount, assetDecimals, snapshot, goldPriceUsdPerOunce }) {
  if (side === "sell") {
    const shareUnits = ethers.parseUnits(String(amount), 18);
    const assetUnits = previewRedeemFromSnapshot(shareUnits, snapshot);
    return buildResolvedQuote({
      side,
      assetSymbol,
      assetUnits,
      shareUnits,
      snapshot,
      goldPriceUsdPerOunce
    });
  }

  const assetUnits = ethers.parseUnits(String(amount), assetDecimals);
  const shareUnits = previewDepositFromSnapshot(assetUnits, snapshot);

  return buildResolvedQuote({
    side,
    assetSymbol,
    assetUnits,
    shareUnits,
    snapshot,
    goldPriceUsdPerOunce
  });
}

module.exports = {
  SHARE_DECIMALS,
  TROY_OUNCE_GRAMS,
  buildDemoVaultSnapshot,
  buildQuoteFromSnapshot,
  buildResolvedQuote,
  goldPriceToOracleUnits,
  impliedGoldClaimFromShares,
  impliedGoldPerShareFromSnapshot,
  normalizeCoverageRatioBps,
  previewDepositFromSnapshot,
  previewRedeemFromSnapshot,
  serializeVaultSnapshot,
  sharePriceFromSnapshot
};
