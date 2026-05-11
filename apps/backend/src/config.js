const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

module.exports = {
  appName: "Gold Vault Tokenizer API",
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  rpcUrl: process.env.RPC_URL || "",
  oracleAddress: process.env.ORACLE_ADDRESS || "",
  vaultAddress: process.env.VAULT_ADDRESS || "",
  routerAddress: process.env.ROUTER_ADDRESS || "",
  usdcAddress: process.env.USDC_ADDRESS || "",
  usdtAddress: process.env.USDT_ADDRESS || "",
  oracleRelayerPrivateKey: process.env.ORACLE_RELAYER_PRIVATE_KEY || "",
  oracleSyncKey: process.env.ORACLE_SYNC_KEY || "",
  goldApiUrl: process.env.GOLD_API_URL || "https://api.gold-api.com/price/XAU",
  fallbackGoldPrice: Number(process.env.FALLBACK_GOLD_PRICE || 3200),
  demoVaultGoldGrams: process.env.DEMO_VAULT_GOLD_GRAMS || "500",
  demoVaultShareSupply: process.env.DEMO_VAULT_SHARE_SUPPLY || "5000",
  demoVaultLiquidityUsd: process.env.DEMO_VAULT_LIQUIDITY_USD || "",
  stablecoinDecimals: Number(process.env.STABLECOIN_DECIMALS || 6),
  tokenName: "VaultAurum",
  tokenSymbol: "VAUR"
};
