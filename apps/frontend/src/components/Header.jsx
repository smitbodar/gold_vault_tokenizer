import { NavLink } from "react-router-dom";
import { shortAddress } from "../lib/formatters";

export function Header({ connected, account, chainName, onConnect, onDisconnect, isConnecting }) {
  const navItems = [
    { to: "/", label: "Overview" },
    { to: "/trade", label: "Trade" },
    { to: "/portfolio", label: "Portfolio" },
    { to: "/vault", label: "Vault" }
  ];

  return (
    <header className="site-header">
      <div className="brand-group">
        <NavLink to="/" className="brand-mark" aria-label="Go to Gold Vault Tokenizer overview">
          <span>VA</span>
        </NavLink>

        <div className="brand-copy">
          <p className="eyebrow">ERC-4626 Gold Vault</p>
          <h1>Gold Vault Tokenizer</h1>
        </div>
      </div>

      <nav className="site-nav" aria-label="Primary">
        {navItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="wallet-section">
        {connected ? (
          <>
            <span className="wallet-info">{shortAddress(account)} on {chainName}</span>
            <button className="disconnect-button" onClick={onDisconnect}>
              Disconnect
            </button>
          </>
        ) : (
          <button className="wallet-button" onClick={onConnect} disabled={isConnecting}>
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </button>
        )}
      </div>
    </header>
  );
}
