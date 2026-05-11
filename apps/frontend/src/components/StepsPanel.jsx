export function StepsPanel() {
  const steps = [
    {
      index: "01",
      title: "Connect and choose route",
      body: "Users connect a wallet and choose whether to enter through direct USDC vault flow or the USDT adapter route."
    },
    {
      index: "02",
      title: "Quote from vault NAV",
      body: "Live XAU/USD values the vault's recorded gold inventory, and ERC-4626 uses that total asset value to price shares."
    },
    {
      index: "03",
      title: "Mint or redeem VAUR",
      body: "Buying mints proportional VAUR shares to the wallet, while selling burns shares through standard vault redemption or router exit."
    },
    {
      index: "04",
      title: "Track portfolio value",
      body: "The interface keeps a live view of share balance, stablecoin balances, vault liquidity, and current portfolio value."
    }
  ];

  return (
    <section className="card steps-card">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Operational Flow</p>
          <h3>Designed to read like a product, not just a prototype</h3>
        </div>
      </div>

      <div className="steps-grid">
        {steps.map((step) => (
          <article key={step.index}>
            <span>{step.index}</span>
            <h4>{step.title}</h4>
            <p>{step.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
