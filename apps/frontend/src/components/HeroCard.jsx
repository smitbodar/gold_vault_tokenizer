import { Link } from "react-router-dom";
import { formatCurrency, formatNumber } from "../lib/formatters";

export function HeroCard({ market, quote, connected, isMarketLoading, isQuoteLoading }) {
  const goldPrice = market?.market?.spotUsdPerOunce ?? 0;
  const sharePrice = market?.vault?.sharePriceUsd ?? 0;
  const impliedGoldPerShare = market?.vault?.impliedGoldPerShareGrams ?? 0;
  const vaultModeLabel = "On-chain vault pricing";

  return (
    <section className="hero-card card">
      <div className="hero-copy">
        <p className="eyebrow">VaultAurum / VAUR</p>
        <h2>Gold exposure built like a real vault desk, not a demo screen.</h2>
        <p className="hero-lead">
          Deposit stablecoins, mint ERC-4626 vault shares, and move in or out of a gold-backed vault position where
          share value floats with the vault&apos;s assets instead of following a hardcoded token price.
        </p>

        <div className="hero-actions">
          <Link to="/trade" className="primary-link">
            Open Trade Desk
          </Link>
          <Link to="/vault" className="secondary-link">
            Inspect Vault Model
          </Link>
        </div>

        <div className="hero-tags">
          <span>{connected ? "Wallet-aware dashboard" : "Guest mode preview"}</span>
          <span>
            {!isMarketLoading && impliedGoldPerShare > 0
              ? `${formatNumber(impliedGoldPerShare, { maximumFractionDigits: 6 })} g implied gold claim`
              : "Dynamic ERC-4626 share claim"}
          </span>
          <span>{vaultModeLabel}</span>
          <span>USDC vault + USDT router</span>
        </div>
      </div>

      <div className="hero-visual">
        <div className="vault-core">
          <div className="vault-ring vault-ring-outer" />
          <div className="vault-ring vault-ring-inner" />
          <div className="vault-center">
            <span>VAUR</span>
            <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(sharePrice)}</strong>
            <small>Vault share price</small>
          </div>
        </div>

        <div className="hero-stats">
          <article>
            <span>Live gold price</span>
            <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(goldPrice)}</strong>
            <small>Per troy ounce</small>
          </article>
          <article>
            <span>Preview output</span>
            <strong>
              {isMarketLoading || isQuoteLoading || !quote ? (
                <span className="value-skeleton" aria-hidden="true" />
              ) : (
                `${formatNumber(quote.shareAmount)} VAUR`
              )}
            </strong>
            <small>Current quote engine preview</small>
          </article>
        </div>
      </div>
    </section>
  );
}
