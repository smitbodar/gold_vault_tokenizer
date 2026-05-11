export const appConfig = {
  apiUrl: import.meta.env.VITE_API_URL || "http://localhost:4000",
  vaultAddress: import.meta.env.VITE_VAULT_ADDRESS || "",
  routerAddress: import.meta.env.VITE_ROUTER_ADDRESS || "",
  usdcAddress: import.meta.env.VITE_USDC_ADDRESS || "",
  usdtAddress: import.meta.env.VITE_USDT_ADDRESS || "",
  chainName: import.meta.env.VITE_CHAIN_NAME || "Sepolia"
};

