const { ethers } = require("ethers");
const config = require("../config");
const { erc20Abi, oracleAbi, routerAbi, vaultAbi } = require("./abis");
const { fetchGoldSpotPrice } = require("./priceService");
const { buildResolvedQuote, goldPriceToOracleUnits, normalizeCoverageRatioBps } = require("./quoteEngine");

let provider;

function getProvider() {
  if (!config.rpcUrl) {
    return null;
  }

  if (!provider) {
    provider = new ethers.JsonRpcProvider(config.rpcUrl);
  }

  return provider;
}

function getContracts() {
  const rpcProvider = getProvider();
  if (!rpcProvider || !config.vaultAddress || !config.oracleAddress) {
    return null;
  }

  return {
    provider: rpcProvider,
    oracle: new ethers.Contract(config.oracleAddress, oracleAbi, rpcProvider),
    vault: new ethers.Contract(config.vaultAddress, vaultAbi, rpcProvider),
    router: config.routerAddress ? new ethers.Contract(config.routerAddress, routerAbi, rpcProvider) : null,
    usdc: config.usdcAddress ? new ethers.Contract(config.usdcAddress, erc20Abi, rpcProvider) : null,
    usdt: config.usdtAddress ? new ethers.Contract(config.usdtAddress, erc20Abi, rpcProvider) : null
  };
}

async function readVaultSnapshot() {
  const contracts = getContracts();
  if (!contracts) {
    return null;
  }

  const [totalAssets, totalSupply, totalGoldGrams, availableLiquidity, coverageRatioBps] = await Promise.all([
    contracts.vault.totalAssets(),
    contracts.vault.totalSupply(),
    contracts.vault.totalGoldGrams(),
    contracts.vault.availableLiquidity(),
    contracts.vault.coverageRatioBps()
  ]);

  return {
    mode: "onchain",
    pricingModel: "erc4626-dynamic",
    assetDecimals: config.stablecoinDecimals,
    assetScale: 10n ** BigInt(config.stablecoinDecimals),
    totalAssetsUnits: totalAssets,
    totalSupplyUnits: totalSupply,
    totalGoldGramsUnits: totalGoldGrams,
    availableLiquidityUnits: availableLiquidity,
    coverageRatioBps: normalizeCoverageRatioBps(coverageRatioBps, totalAssets, availableLiquidity)
  };
}

async function readTradeQuote({ side, asset, amount, goldPriceUsdPerOunce }) {
  const contracts = getContracts();
  if (!contracts) {
    return null;
  }

  const normalizedAsset = String(asset).toUpperCase();
  const snapshot = await readVaultSnapshot();

  if (side === "sell") {
    const shareUnits = ethers.parseUnits(String(amount), 18);
    const assetUnits =
      normalizedAsset === "USDT" && contracts.router
        ? await contracts.router.previewSellToUSDT(shareUnits)
        : await contracts.vault.previewRedeem(shareUnits);

    return buildResolvedQuote({
      side,
      assetSymbol: normalizedAsset,
      assetUnits,
      shareUnits,
      snapshot,
      goldPriceUsdPerOunce
    });
  }

  const assetUnits = ethers.parseUnits(String(amount), config.stablecoinDecimals);
  const shareUnits =
    normalizedAsset === "USDT" && contracts.router
      ? await contracts.router.previewBuyWithUSDT(assetUnits)
      : await contracts.vault.previewDeposit(assetUnits);

  return buildResolvedQuote({
    side,
    assetSymbol: normalizedAsset,
    assetUnits,
    shareUnits,
    snapshot,
    goldPriceUsdPerOunce
  });
}

async function readPortfolio(address) {
  const contracts = getContracts();
  if (!contracts) {
    return {
      connected: false,
      address,
      balances: {
        vaur: "0",
        usdc: "0",
        usdt: "0"
      },
      vault: null
    };
  }

  const [vaurBalance, usdcBalance, usdtBalance, currentValue, totalAssets, totalSupply, liquidity, coverageRatioBps] =
    await Promise.all([
      contracts.vault.balanceOf(address),
      contracts.usdc ? contracts.usdc.balanceOf(address) : Promise.resolve(0n),
      contracts.usdt ? contracts.usdt.balanceOf(address) : Promise.resolve(0n),
      contracts.vault.previewRedeem(await contracts.vault.balanceOf(address)),
      contracts.vault.totalAssets(),
      contracts.vault.totalSupply(),
      contracts.vault.availableLiquidity(),
      contracts.vault.coverageRatioBps()
    ]);

  const normalizedCoverageRatioBps = normalizeCoverageRatioBps(coverageRatioBps, totalAssets, liquidity);

  return {
    connected: true,
    address,
    balances: {
      vaur: ethers.formatUnits(vaurBalance, 18),
      usdc: ethers.formatUnits(usdcBalance, config.stablecoinDecimals),
      usdt: ethers.formatUnits(usdtBalance, config.stablecoinDecimals)
    },
    vault: {
      currentValueUsd: ethers.formatUnits(currentValue, config.stablecoinDecimals),
      totalAssetsUsd: ethers.formatUnits(totalAssets, config.stablecoinDecimals),
      totalSupply: ethers.formatUnits(totalSupply, 18),
      availableLiquidityUsd: ethers.formatUnits(liquidity, config.stablecoinDecimals),
      coverageRatioBps: Number(normalizedCoverageRatioBps)
    }
  };
}

async function syncOraclePrice() {
  if (!config.rpcUrl || !config.oracleAddress || !config.oracleRelayerPrivateKey) {
    throw new Error("Oracle sync is not configured");
  }

  const provider = getProvider();
  const wallet = new ethers.Wallet(config.oracleRelayerPrivateKey, provider);
  const oracle = new ethers.Contract(config.oracleAddress, oracleAbi, wallet);
  const market = await fetchGoldSpotPrice();
  const oracleUnits = goldPriceToOracleUnits(market.spotUsdPerOunce);

  const tx = await oracle.setPrice(oracleUnits);
  const receipt = await tx.wait();

  return {
    market,
    txHash: receipt.hash
  };
}

module.exports = {
  getContracts,
  readPortfolio,
  readTradeQuote,
  readVaultSnapshot,
  syncOraclePrice
};
