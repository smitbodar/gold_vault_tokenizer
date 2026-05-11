# Gold Vault Tokenizer

Gold Vault Tokenizer is a full-stack tokenized gold MVP built around an ERC-4626 vault. Users connect a wallet, deposit stablecoins, receive `VAUR` shares that represent tokenized gold exposure, and redeem those shares back into stablecoins at the current vault price.

## What ships in this repo

- `apps/frontend`: React + Vite trading dashboard with wallet connect, buy/sell flows, live market cards, and portfolio tracking.
- `apps/backend`: Node + Express API for live XAU/USD pricing, quote generation, portfolio reads, and oracle sync.
- `packages/contracts`: Solidity contracts for the gold oracle, the ERC-4626 vault, the USDT adapter router, deployment scripts, and tests.

## ERC-4626 design

`VAUR` is the ERC-4626 share token.

- Canonical vault asset: `USDC`
- Share token: `VaultAurum (VAUR)`
- Share pricing: dynamic ERC-4626 NAV per share
- Buy with USDC: direct `deposit()` into the ERC-4626 vault
- Sell to USDC: direct `redeem()` from the ERC-4626 vault
- Buy and sell with USDT: routed through `StablecoinRouter`, which normalizes the trade into the USDC-based vault

ERC-4626 only supports a single underlying asset, so the vault is intentionally USDC-based and USDT support is handled through the router adapter.

## Pricing formula

The vault derives share value from total assets and total supply:

```text
totalAssets =
  totalGoldGrams * goldPricePerGram

sharePriceUsd =
  totalAssets / totalSupply
```

The backend fetches the live XAU/USD price and can push it to the on-chain `GoldPriceOracle`. The vault reads that oracle, values the recorded gold inventory in `totalAssets()`, and then relies on standard ERC-4626 proportional share math for deposits and redemptions.

## Quick start

1. Install dependencies:

```bash
npm install --cache .npm-cache
```

2. Copy environment files and fill addresses / RPC values:

```bash
copy apps\backend\.env.example apps\backend\.env
copy apps\frontend\.env.example apps\frontend\.env
copy packages\contracts\.env.example packages\contracts\.env
```

3. Run the app locally:

```bash
npm run dev:backend
npm run dev:frontend
```

4. Compile or test contracts:

```bash
npm run compile:contracts
npm run test:contracts
```

## Contract flow

### `GoldPriceOracle.sol`

- Stores the latest XAU/USD price with 8 decimals
- Updated by an authorized owner or backend relayer

### `VaultAurum4626.sol`

- Inherits ERC-4626
- Uses USDC as the canonical asset
- Mints `VAUR` shares to depositors
- Values vault assets from recorded gold inventory and the gold oracle
- Uses proportional ERC-4626 share math instead of a fixed grams-per-token mapping
- Exposes liquidity and coverage helpers for the UI

### `StablecoinRouter.sol`

- Accepts USDT on buy and mints VAUR through the vault
- Accepts VAUR on sell and returns USDT
- Requires operator-managed USDC/USDT buffers for adapter liquidity

## Backend endpoints

- `GET /api/health`
- `GET /api/market/spot`
- `GET /api/market/quote?side=buy|sell&asset=USDC|USDT&amount=...`
- `GET /api/portfolio/:walletAddress`
- `POST /api/oracle/sync`

`POST /api/oracle/sync` expects the `x-oracle-sync-key` header to match `ORACLE_SYNC_KEY`.

## Verification completed

These checks were run in this workspace:

- Frontend production build: passed
- Contract test suite: passed
- Backend syntax check: passed

## Production notes

- The router needs active USDC and USDT liquidity buffers to service adapter trades.
- The backend currently expects the gold API response to include a `price` field and falls back to the configured `FALLBACK_GOLD_PRICE` if the upstream provider is unavailable.
- In demo mode, the backend can simulate an ERC-4626 vault snapshot for quotes until RPC and contract addresses are configured.
- In live mode, operators must keep `totalGoldGrams` updated so vault NAV stays aligned with the real gold inventory being represented.
- For production, pin all external providers, add access control around oracle updates, monitor vault coverage, and define treasury / real-gold custody operations clearly.
