import { formatCurrency, formatNumber } from "../lib/formatters";

export function MetricTicker({ market, portfolio, connected, chainName }) {
  const coverageRatio = (portfolio?.vault?.coverageRatioBps || market?.vault?.coverageRatioBps || 0) / 100;

  const items = [
    {
      label: "Gold Spot",
      value: formatCurrency(market?.market?.spotUsdPerOunce || 0),
      detail: "XAU / troy ounce"
    },
    {
      label: "VAUR Price",
      value: formatCurrency(market?.vault?.sharePriceUsd || 0),
      detail: "Per vault share"
    },
    {
      label: "Coverage",
      value: `${formatNumber(coverageRatio, { maximumFractionDigits: 2 })}%`,
      detail: "Vault liquidity ratio"
    },
    {
      label: "Vault Feed",
      value: market ? "On-chain NAV" : "Loading...",
      detail: connected ? `${chainName} / Wallet live` : `${chainName} / Guest preview`
    }
  ];

  return (
    <section className="ticker-bar" aria-label="Protocol metrics">
      {items.map((item) => (
        <article key={item.label} className="ticker-item">
          <span>{item.label}</span>
          <strong>{market || item.label === "Coverage" ? item.value : <span className="value-skeleton" aria-hidden="true" />}</strong>
          <small>{item.detail}</small>
        </article>
      ))}
    </section>
  );
}
