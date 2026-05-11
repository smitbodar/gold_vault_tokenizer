import { formatCurrency, formatNumber } from "../lib/formatters";

export function MarketPanel({ market, portfolio, isLoading }) {
  const vaultLiquidity = Number(market?.vault?.availableLiquidityUsd || 0);
  const coverageRatioBps = market?.vault?.coverageRatioBps || 0;
  const coverageRatio = coverageRatioBps / 100;
  const coverageWidth = Math.max(8, Math.min(coverageRatio, 100));
  const impliedGoldPerShare = market?.vault?.impliedGoldPerShareGrams || 0;
  const pricingSource = "On-chain vault state";

  return (
    <section className="card market-card">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Vault Metrics</p>
          <h3>Pricing and reserve posture</h3>
        </div>
      </div>

      <div className="market-grid">
        <article>
          <span>XAU/USD</span>
          <strong>{isLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.market?.spotUsdPerOunce || 0)}</strong>
          <small>Live market input</small>
        </article>
        <article>
          <span>VAUR / token</span>
          <strong>{isLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.vault?.sharePriceUsd || 0)}</strong>
          <small>
            {!isLoading && impliedGoldPerShare > 0
              ? `${formatNumber(impliedGoldPerShare, { maximumFractionDigits: 6 })} g implied gold claim`
              : "Dynamic NAV per share"}
          </small>
        </article>
        <article>
          <span>Vault liquidity</span>
          <strong>{isLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(vaultLiquidity)}</strong>
          <small>USDC currently inside vault</small>
        </article>
        <article>
          <span>Coverage ratio</span>
          <strong>
            {isLoading ? <span className="value-skeleton" aria-hidden="true" /> : `${formatNumber(coverageRatio, { maximumFractionDigits: 2 })}%`}
          </strong>
          <small>Liquidity versus current liabilities</small>
        </article>
      </div>

      <div className="coverage-meter" aria-label="Vault coverage meter">
        <div className="coverage-track">
          <span style={{ width: `${coverageWidth}%` }} />
        </div>
        <div className="coverage-meta">
          <small>Gold feed: {market?.market?.source || "API / fallback"}</small>
          <small>Vault pricing: {pricingSource}</small>
          <small>Updated: {isLoading ? "Syncing..." : market?.market?.updatedAt || "Awaiting feed"}</small>
        </div>
      </div>
    </section>
  );
}
