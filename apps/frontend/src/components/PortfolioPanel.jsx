import { formatCurrency, formatNumber, shortAddress } from "../lib/formatters";

export function PortfolioPanel({ account, portfolio, connected, onConnect, isLoading }) {
  function renderValue(value) {
    if (isLoading) {
      return <span className="value-skeleton" aria-hidden="true" />;
    }

    return value;
  }

  return (
    <section className="card portfolio-card">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Wallet Portfolio</p>
          <h3>{account ? shortAddress(account) : "Connect to unlock your vault view"}</h3>
        </div>
      </div>

      {connected ? (
        <div className="portfolio-grid">
          <article>
            <span>VAUR balance</span>
            <strong>{renderValue(formatNumber(portfolio?.balances?.vaur || 0))}</strong>
            <small>Gold-backed vault shares</small>
          </article>
          <article>
            <span>Current value</span>
            <strong>{renderValue(formatCurrency(portfolio?.vault?.currentValueUsd || 0))}</strong>
            <small>Based on live vault pricing</small>
          </article>
          <article>
            <span>USDC balance</span>
            <strong>{renderValue(formatNumber(portfolio?.balances?.usdc || 0))}</strong>
            <small>Canonical vault asset</small>
          </article>
          <article>
            <span>USDT balance</span>
            <strong>{renderValue(formatNumber(portfolio?.balances?.usdt || 0))}</strong>
            <small>Adapter liquidity asset</small>
          </article>
        </div>
      ) : (
        <div className="empty-state">
          <p className="muted">
            Connect a wallet to see your live VAUR balance, current stablecoin balances, and the value of your gold
            exposure.
          </p>
          <button className="secondary-button" onClick={onConnect}>
            Connect Wallet
          </button>
        </div>
      )}
    </section>
  );
}
