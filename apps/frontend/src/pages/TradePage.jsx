import { Link } from "react-router-dom";
import { MarketPanel } from "../components/MarketPanel";
import { TradePanel } from "../components/TradePanel";

const executionNotes = [
  {
    title: "Direct vault path",
    body: "USDC trades call ERC-4626 deposit and redeem directly, which keeps the most standard flow in the center."
  },
  {
    title: "Adapter path",
    body: "USDT support stays user-friendly through the router while the vault keeps a single canonical asset."
  },
  {
    title: "Quote-first interaction",
    body: "Users can see what they will mint or redeem before they sign, which makes the trade desk feel safer."
  }
];

export function TradePage({
  connected,
  form,
  market,
  isMarketLoading,
  isQuoteLoading,
  portfolio,
  quote,
  status,
  busy,
  routerEnabled,
  onChange,
  onSubmit
}) {
  return (
    <div className="page-stack">
      <section className="card page-banner trade-banner">
        <div>
          <p className="eyebrow">Trade Desk</p>
          <h2>Execute buy and sell flows with a dedicated page built for action.</h2>
          <p>
            This page puts the trade panel first, keeps market context beside it, and removes the feeling that users
            are acting inside a crowded dashboard.
          </p>
        </div>

        <div className="banner-actions">
          <Link to="/vault" className="secondary-link">
            Review Vault Model
          </Link>
        </div>
      </section>

      <div className="detail-grid trade-page-grid">
        <TradePanel
          connected={connected}
          form={form}
          quote={quote}
          isMarketLoading={isMarketLoading}
          isQuoteLoading={isQuoteLoading}
          portfolio={portfolio}
          status={status}
          busy={busy}
          routerEnabled={routerEnabled}
          onChange={onChange}
          onSubmit={onSubmit}
        />

        <div className="detail-side-column">
          <MarketPanel market={market} portfolio={portfolio} isLoading={isMarketLoading} />

          <section className="card rail-card">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Execution Notes</p>
                <h3>What this page communicates</h3>
              </div>
            </div>

            <div className="rail-list">
              {executionNotes.map((note) => (
                <article key={note.title}>
                  <h4>{note.title}</h4>
                  <p>{note.body}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
