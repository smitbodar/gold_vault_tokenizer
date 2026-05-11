import { Link } from "react-router-dom";
import { PortfolioPanel } from "../components/PortfolioPanel";
import { formatCurrency, formatNumber } from "../lib/formatters";

export function PortfolioPage({ connected, account, portfolio, market, isMarketLoading, onConnect }) {
  const holdings = [
    {
      label: "VAUR position",
      value: Number(portfolio?.vault?.currentValueUsd || 0),
      detail: `${formatNumber(portfolio?.balances?.vaur || 0)} VAUR`
    },
    {
      label: "USDC wallet",
      value: Number(portfolio?.balances?.usdc || 0),
      detail: "Canonical asset balance"
    },
    {
      label: "USDT wallet",
      value: Number(portfolio?.balances?.usdt || 0),
      detail: "Adapter route balance"
    }
  ];

  const totalValue = holdings.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="page-stack">
      <section className="card page-banner portfolio-banner">
        <div>
          <p className="eyebrow">Portfolio</p>
          <h2>Give users a dedicated place to understand their position, not just their latest transaction.</h2>
          <p>
            Portfolio breaks balances out cleanly and makes it easier to understand how much of the wallet is currently
            sitting in gold-backed vault exposure.
          </p>
        </div>

        <div className="banner-metrics">
              <div>
                <span>Total tracked value</span>
                <strong>{formatCurrency(totalValue)}</strong>
              </div>
              <div>
                <span>Live VAUR price</span>
                <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.vault?.sharePriceUsd || 0)}</strong>
              </div>
            </div>
      </section>

      <div className="detail-grid portfolio-page-grid">
        <PortfolioPanel
          account={account}
          portfolio={portfolio}
          connected={connected}
          onConnect={onConnect}
          isLoading={connected && isMarketLoading}
        />

        <section className="card allocation-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Allocation</p>
              <h3>Where the wallet is sitting right now</h3>
            </div>
          </div>

          {connected ? (
            <div className="allocation-list">
              {holdings.map((item) => {
                const width = totalValue > 0 ? Math.max(6, (item.value / totalValue) * 100) : 0;

                return (
                  <article key={item.label}>
                    <div className="allocation-topline">
                      <span>{item.label}</span>
                      <strong>{formatCurrency(item.value)}</strong>
                    </div>
                    <div className="allocation-bar">
                      <span style={{ width: `${width}%` }} />
                    </div>
                    <small>{item.detail}</small>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <p className="muted">Connect a wallet to render live allocation bars and current portfolio value.</p>
              <button className="secondary-button" onClick={onConnect}>
                Connect Wallet
              </button>
            </div>
          )}
        </section>
      </div>

      <section className="card narrative-card">
        <p className="eyebrow">Next Action</p>
        <h3>Portfolio should always lead users back to a clear move.</h3>
        <p>
          After reading balances and value, users can return to the trade desk to rebalance stablecoins and vault share
          exposure without hunting for the right control.
        </p>
        <div className="command-actions">
          <Link to="/trade" className="primary-link">
            Rebalance on Trade Page
          </Link>
        </div>
      </section>
    </div>
  );
}
