import { MarketPanel } from "../components/MarketPanel";
import { formatCurrency } from "../lib/formatters";

const vaultCards = [
  {
    title: "ERC-4626 core",
    body: "The vault keeps USDC as its canonical asset so deposits and redemptions stay standards-based and proportional."
  },
  {
    title: "Gold-backed valuation",
    body: "Recorded gold inventory and the oracle feed determine totalAssets, so VAUR pricing flows from vault NAV instead of a fixed token rate."
  },
  {
    title: "Stablecoin flexibility",
    body: "USDT is offered through a separate router layer so the user experience stays broad without compromising vault semantics."
  }
];

export function VaultPage({ market, portfolio, isMarketLoading }) {
  return (
    <div className="page-stack">
      <section className="card page-banner vault-banner">
        <div>
          <p className="eyebrow">Vault Transparency</p>
          <h2>The vault page should explain why the product is credible, not just what buttons it has.</h2>
          <p>
            This route is where users inspect pricing, liquidity posture, and the architecture behind VAUR as a dynamic
            ERC-4626 vault share tied to gold-backed assets.
          </p>
        </div>

        <div className="banner-metrics">
              <div>
                <span>Vault liquidity</span>
                <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.vault?.availableLiquidityUsd || 0)}</strong>
              </div>
              <div>
                <span>Total assets</span>
                <strong>{isMarketLoading ? <span className="value-skeleton" aria-hidden="true" /> : formatCurrency(market?.vault?.totalAssetsUsd || 0)}</strong>
              </div>
            </div>
          </section>

      <div className="detail-grid vault-page-grid">
        <MarketPanel market={market} portfolio={portfolio} isLoading={isMarketLoading} />

        <section className="card formula-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Share Formula</p>
              <h3>VAUR is a floating claim on vault assets</h3>
            </div>
          </div>

          <div className="formula-line">totalAssets = totalGoldGrams x gold price per gram</div>
          <div className="formula-line">shares minted = assets x totalSupply / totalAssets</div>
          <p>
            The vault only uses gold logic inside totalAssets. Share minting and redemption stay inside the normal
            ERC-4626 ratio, which keeps ownership proportional as the vault grows.
          </p>
        </section>
      </div>

      <section className="vault-card-grid">
        {vaultCards.map((card) => (
          <article key={card.title} className="card vault-explain-card">
            <p className="eyebrow">Protocol Layer</p>
            <h3>{card.title}</h3>
            <p>{card.body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
