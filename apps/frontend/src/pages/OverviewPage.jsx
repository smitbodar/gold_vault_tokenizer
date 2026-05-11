import { Link } from "react-router-dom";
import { HeroCard } from "../components/HeroCard";
import { PortfolioPanel } from "../components/PortfolioPanel";
import { StepsPanel } from "../components/StepsPanel";
import { formatCurrency, formatNumber } from "../lib/formatters";

const pillars = [
  {
    title: "Institutional-feel entry point",
    body: "Overview explains the product clearly first, then lets the user move into trading without getting lost."
  },
  {
    title: "Vault-first mechanics",
    body: "USDC remains the ERC-4626 canonical asset so minting and redemption keep a standards-based core."
  },
  {
    title: "Real-time gold framing",
    body: "VAUR is explained as a vault share whose value moves with the gold-backed assets inside the ERC-4626 vault."
  }
];

export function OverviewPage({ connected, account, market, isMarketLoading, isQuoteLoading, quote, portfolio, onConnect }) {
  return (
    <div className="page-stack">
      <div className="overview-hero-grid">
        <HeroCard
          market={market}
          quote={quote}
          connected={connected}
          isMarketLoading={isMarketLoading}
          isQuoteLoading={isQuoteLoading}
        />

        <div className="hero-side-column">
          <PortfolioPanel
            account={account}
            portfolio={portfolio}
            connected={connected}
            onConnect={onConnect}
            isLoading={connected && isMarketLoading}
          />

          <section className="card command-card">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Command Center</p>
                <h3>Move through the product quickly</h3>
              </div>
            </div>

            <div className="command-actions">
              <Link to="/trade" className="primary-link">
                Go to Trade
              </Link>
              <Link to="/portfolio" className="secondary-link">
                View Portfolio
              </Link>
            </div>

            <div className="info-list">
              <div>
                <span>Share price</span>
                <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.vault?.sharePriceUsd || 0)}</strong>
              </div>
              <div>
                <span>Preview VAUR</span>
                <strong>
                  {isMarketLoading || isQuoteLoading || !quote ? (
                    <span className="value-skeleton" aria-hidden="true" />
                  ) : (
                    `${formatNumber(quote?.shareAmount || 0)} VAUR`
                  )}
                </strong>
              </div>
              <div>
                <span>Vault liquidity</span>
                <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.vault?.availableLiquidityUsd || 0)}</strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section className="card feature-band">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Design Direction</p>
            <h3>Multi-page, user-friendly, and heavy enough to feel like a real fintech product</h3>
          </div>
        </div>

        <div className="feature-grid">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="feature-item">
              <h4>{pillar.title}</h4>
              <p>{pillar.body}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="content-grid">
        <section className="card narrative-card">
          <p className="eyebrow">Why This Layout Works</p>
          <h3>Users get a landing page feel without losing access to core trading tools.</h3>
          <p>
            The overview page gives product story, live pricing, and access to the connected wallet state. Dedicated
            pages then handle execution, portfolio review, and vault transparency separately so the interface feels
            easier to trust and easier to scale.
          </p>
        </section>

        <section className="card formula-card">
          <p className="eyebrow">Pricing Model</p>
          <h3>VAUR price comes from vault NAV, not a fixed gram mapping.</h3>
          <div className="formula-line">totalAssets = recorded gold grams x live gold price per gram</div>
          <div className="formula-line">share NAV = totalAssets / totalSupply</div>
          <p>
            Deposits and redemptions then use the ERC-4626 asset-to-share ratio, so users receive proportional
            ownership instead of a manually priced token amount.
          </p>
        </section>
      </div>

      <StepsPanel />
    </div>
  );
}
