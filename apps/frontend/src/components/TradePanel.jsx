import { formatCurrency, formatNumber } from "../lib/formatters";

const ASSETS = ["USDC", "USDT"];
const SIDES = [
  { key: "buy", label: "Buy VAUR" },
  { key: "sell", label: "Sell VAUR" }
];

export function TradePanel({
  connected,
  form,
  quote,
  isMarketLoading,
  isQuoteLoading,
  portfolio,
  status,
  busy,
  routerEnabled,
  onChange,
  onSubmit
}) {
  const quickAmounts =  ["50", "100", "250", "500"]  ;
  const numericAmount = Number(form.amount);
  const vaurBalance = Number(portfolio?.balances?.vaur || 0);
  const activeStableBalance = Number(form.asset === "USDT" ? portfolio?.balances?.usdt || 0 : portfolio?.balances?.usdc || 0);
  const hasValidAmount = Number.isFinite(numericAmount) && numericAmount > 0;
  const exceedsVaultBalance = form.side === "sell" && hasValidAmount && numericAmount > vaurBalance;
  const exceedsStableBalance = form.side === "buy" && hasValidAmount && numericAmount > activeStableBalance;
  const showQuoteLoader = isMarketLoading || isQuoteLoading || !quote;

  function renderMetric(value, suffix = "") {
    if (showQuoteLoader) {
      return <span className="value-skeleton" aria-hidden="true"  />;
    }

    return `${value}${suffix}`;
  }

  function applyMaxSell() {
    onChange("amount", String(vaurBalance));
  }

  function applyMaxBuy() {
    onChange("amount", String(activeStableBalance));
  }

  return (
    <section className="card trade-card">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Execution Desk</p>
          <h3>Trade VaultAurum</h3>
        </div>
        <span className="status-pill">{connected ? "Wallet ready" : "Wallet required"}</span>
      </div>

      <div className="segmented-control">
        {SIDES.map((side) => (
          <button
            key={side.key}
            type="button"
            className={form.side === side.key ? "active" : ""}
            onClick={() => onChange("side", side.key)}
          >
            {side.label}
          </button>
        ))}
      </div>

      <div className="asset-toggle">
        {ASSETS.map((asset) => {
          const disabled = asset === "USDT" && !routerEnabled;
          return (
            <button
              key={asset}
              type="button"
              className={form.asset === asset ? "active" : ""}
              onClick={() => onChange("asset", asset)}
              disabled={disabled}
            >
              {asset}
            </button>
          );
        })}
      </div>

      <div className="trade-inline-meta">
        <span>
          {form.side === "buy" ? "Minting proportional VAUR shares from stablecoins" : "Redeeming VAUR back to stablecoins"}
        </span>
        <strong>{form.asset === "USDT" ? "Adapter route" : "Direct ERC-4626 route"}</strong>
      </div>

      <label className="field">
        <span>{form.side === "buy" ? `Deposit ${form.asset}` : "Redeem VAUR shares"}</span>
        <input
          type="number"
          min="0"
          step="0.0001"
          value={form.amount}
          onChange={(event) => onChange("amount", event.target.value)}
          placeholder={form.side === "buy" ? "250" : "10"}
        />
      </label>

      <div className="quick-pills" aria-label="Suggested trade amounts">
        {quickAmounts.map((amount) => (
          <button key={amount} type="button" onClick={() => onChange("amount", amount)}>
            {form.side === "buy" ? `${amount} ${form.asset}` : `${amount} VAUR`}
          </button>
        ))}
        {form.side === "buy" ? (
          <button type="button" className="quick-pill-max" onClick={applyMaxBuy} disabled={!connected}>
            Max
          </button>
        ) : null}
        {form.side === "sell" ? (
          <button type="button" className="quick-pill-max" onClick={applyMaxSell} disabled={!connected}>
            Max
          </button>
        ) : null}
      </div>

      <div className="quote-box">
        <div>
          <span>Gold price</span>
          <strong>{showQuoteLoader ? renderMetric() : formatCurrency(quote?.goldPriceUsdPerOunce || 0)}</strong>
        </div>
        <div>
          <span>VAUR price</span>
          <strong>{showQuoteLoader ? renderMetric() : formatCurrency(quote?.sharePriceUsd || 0)}</strong>
        </div>
        <div>
          <span>{form.side === "buy" ? "You receive" : `You receive ${form.asset}`}</span>
          <strong>
            {showQuoteLoader
              ? renderMetric()
              : form.side === "buy"
                ? `${formatNumber(quote?.shareAmount || 0)} VAUR`
                : `${formatNumber(quote?.assetAmount || 0)} ${form.asset}`}
          </strong>
        </div>
        <div>
          <span>{quote?.impliedGoldClaimGrams ? "Current gold claim" : "Gold-equivalent exposure"}</span>
          <strong>
            {showQuoteLoader ? renderMetric() : `${formatNumber(quote?.impliedGoldClaimGrams || quote?.goldEquivalentGrams || 0)} g`}
          </strong>
        </div>
      </div>

      <button
        className="primary-button"
        onClick={onSubmit}
        disabled={!connected || busy || !hasValidAmount || exceedsVaultBalance || exceedsStableBalance}
      >
        {busy ? "Submitting transaction..." : form.side === "buy" ? `Buy with ${form.asset}` : `Sell to ${form.asset}`}
      </button>

      <p className="helper-text">
        {form.asset === "USDT"
          ? "USDT uses the router adapter while the ERC-4626 vault keeps USDC as the canonical underlying asset."
          : "USDC interacts directly with the ERC-4626 vault for proportional minting and redemption."}
      </p>

      {exceedsStableBalance ? <p className="feedback error">You can&apos;t buy with more than your {form.asset} wallet balance.</p> : null}
      {exceedsVaultBalance ? <p className="feedback error">You can&apos;t sell more than your vault balance.</p> : null}
      {status?.message ? <p className={`feedback ${status.kind}`}>{status.message}</p> : null}
    </section>
  );
}
