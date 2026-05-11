module.exports = {
  oracleAbi: [
    "function latestPrice() view returns (uint256)",
    "function snapshotData() view returns (uint256 xauUsd, uint64 updatedAt)",
    "function setPrice(uint256 xauUsd)"
  ],
  vaultAbi: [
    "function asset() view returns (address)",
    "function balanceOf(address account) view returns (uint256)",
    "function previewDeposit(uint256 assets) view returns (uint256)",
    "function previewRedeem(uint256 shares) view returns (uint256)",
    "function totalAssets() view returns (uint256)",
    "function totalSupply() view returns (uint256)",
    "function totalGoldGrams() view returns (uint256)",
    "function availableLiquidity() view returns (uint256)",
    "function coverageRatioBps() view returns (uint256)"
  ],
  routerAbi: [
    "function previewBuyWithUSDT(uint256 usdtAmount) view returns (uint256)",
    "function previewSellToUSDT(uint256 shareAmount) view returns (uint256)"
  ],
  erc20Abi: [
    "function balanceOf(address account) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)",
    "function transfer(address to, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function transferFrom(address from, address to, uint256 amount) returns (bool)"
  ]
};
