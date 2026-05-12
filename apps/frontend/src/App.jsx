import { startTransition, useEffect, useState } from "react";
import { ethers } from "ethers";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Header } from "./components/Header";
import { MetricTicker } from "./components/MetricTicker";
import { appConfig } from "./config";
import erc20Abi from "./abis/ERC20.json";
import routerAbi from "./abis/StablecoinRouter.json";
import vaultAbi from "./abis/VaultAurum4626.json";
import { OverviewPage } from "./pages/OverviewPage";
import { PortfolioPage } from "./pages/PortfolioPage";
import { TradePage } from "./pages/TradePage";
import { VaultPage } from "./pages/VaultPage";

const EMPTY_PORTFOLIO = {
  balances: {
    vaur: "0",
    usdc: "0",
    usdt: "0"
  },
  vault: {
    currentValueUsd: "0",
    totalAssetsUsd: "0",
    totalSupply: "0",
    availableLiquidityUsd: "0",
    coverageRatioBps: 0
  }
};

const TROY_OUNCE_GRAMS = 31.1034768;
const MARKET_RETRY_DELAYS_MS = [1200, 2500, 5000];

function normalizeCoverageRatioBps(value, totalAssets) {
  if (totalAssets === 0n || value > 1000000n) {
    return 10000;
  }

  return Number(value);
}

function buildUiQuote({ form, market }) {
  const amount = Number(form.amount);
  const sharePriceUsd = Number(market?.vault?.sharePriceUsd || 0);
  const goldPriceUsdPerOunce = Number(market?.market?.spotUsdPerOunce || 0);
  const impliedGoldPerShareGrams = Number(market?.vault?.impliedGoldPerShareGrams || 0);

  if (!Number.isFinite(sharePriceUsd) || sharePriceUsd <= 0) {
    return null;
  }

  const normalizedAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;

  if (form.side === "buy") {
    const shareAmount = normalizedAmount / sharePriceUsd;
    return {
      side: form.side,
      assetSymbol: form.asset,
      assetAmount: normalizedAmount,
      shareAmount,
      sharePriceUsd,
      goldPriceUsdPerOunce,
      goldEquivalentGrams: goldPriceUsdPerOunce > 0 ? (normalizedAmount / goldPriceUsdPerOunce) * TROY_OUNCE_GRAMS : 0,
      impliedGoldClaimGrams: impliedGoldPerShareGrams > 0 ? shareAmount * impliedGoldPerShareGrams : 0
    };
  }

  const assetAmount = normalizedAmount * sharePriceUsd;
  return {
    side: form.side,
    assetSymbol: form.asset,
    assetAmount,
    shareAmount: normalizedAmount,
    sharePriceUsd,
    goldPriceUsdPerOunce,
    goldEquivalentGrams: goldPriceUsdPerOunce > 0 ? (assetAmount / goldPriceUsdPerOunce) * TROY_OUNCE_GRAMS : 0,
    impliedGoldClaimGrams: impliedGoldPerShareGrams > 0 ? normalizedAmount * impliedGoldPerShareGrams : 0
  };
}

function App() {
  const [wallet, setWallet] = useState({
    account: "",
    provider: null,
    signer: null
  });
  const [market, setMarket] = useState(null);
  const [isMarketLoading, setIsMarketLoading] = useState(true);
  const [portfolio, setPortfolio] = useState(EMPTY_PORTFOLIO);
  const [form, setForm] = useState({
    side: "buy",
    asset: "USDC",
    amount: "250"
  });
  const [quote, setQuote] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isQuoteLoading, setIsQuoteLoading] = useState(true);
  const [status, setStatus] = useState({
    kind: "neutral",
    message: ""
  });

  const routerEnabled = Boolean(appConfig.routerAddress);
  const connected = Boolean(wallet.account);

  useEffect(() => {
    loadMarket({ showLoader: true });
    const intervalId = window.setInterval(() => loadMarket({ showLoader: false }), 60000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!market) {
      setQuote(null);
      setIsQuoteLoading(true);
      return;
    }

    const nextQuote = buildUiQuote({ form, market });
    startTransition(() => {
      setQuote(nextQuote);
      setIsQuoteLoading(false);
    });
  }, [form, market]);

  useEffect(() => {
    if (!window.ethereum) {
      return undefined;
    }

    const handleAccountsChanged = async (accounts) => {
      if (!accounts.length) {
        setWallet({
          account: "",
          provider: null,
          signer: null
        });
        setPortfolio(EMPTY_PORTFOLIO);
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const account = await signer.getAddress();

      setWallet({
        account,
        provider,
        signer
      });

      await refreshPortfolio(provider, account);
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
    };
  }, []);

  async function fetchJsonWithRetry(url, retryDelaysMs) {
    let lastError = null;

    for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
      try {
        const response = await fetch(url, {
          headers: {
            Accept: "application/json"
          }
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          throw new Error(payload?.error || `Request failed with ${response.status}`);
        }

        return await response.json();
      } catch (error) {
        lastError = error;
        if (attempt === retryDelaysMs.length) {
          break;
        }

        await new Promise((resolve) => {
          window.setTimeout(resolve, retryDelaysMs[attempt]);
        });
      }
    }

    throw lastError || new Error("Request failed");
  }

  async function loadMarket({ showLoader = false } = {}) {
    if (showLoader || !market) {
      startTransition(() => {
        setIsMarketLoading(true);
        setIsQuoteLoading(true);
      });
    }

    try {
      const payload = await fetchJsonWithRetry(`${appConfig.apiUrl}/api/market/spot`, MARKET_RETRY_DELAYS_MS);
      startTransition(() => {
        setMarket(payload);
        setQuote(buildUiQuote({ form, market: payload }));
        setIsMarketLoading(false);
        setIsQuoteLoading(false);
      });
    } catch (error) {
      startTransition(() => {
        if (!market) {
          setMarket(null);
          setIsQuoteLoading(true);
        }
        setIsMarketLoading(!market);
        setStatus((current) => ({
          kind: current.kind === "pending" ? current.kind : "error",
          message: current.kind === "pending" ? current.message : error.message || "Live vault data is still loading."
        }));
      });
    }
  }

  async function refreshPortfolio(provider = wallet.provider, account = wallet.account) {
    if (!provider || !account || !appConfig.vaultAddress || !appConfig.usdcAddress || !appConfig.usdtAddress) {
      return;
    }

    const vault = new ethers.Contract(appConfig.vaultAddress, vaultAbi, provider);
    const usdc = new ethers.Contract(appConfig.usdcAddress, erc20Abi, provider);
    const usdt = new ethers.Contract(appConfig.usdtAddress, erc20Abi, provider);

    const [vaurBalance, usdcBalance, usdtBalance, totalAssets, totalSupply, liquidity, coverageRatioBps] =
      await Promise.all([
        vault.balanceOf(account),
        usdc.balanceOf(account),
        usdt.balanceOf(account),
        vault.totalAssets(),
        vault.totalSupply(),
        vault.availableLiquidity(),
        vault.coverageRatioBps()
      ]);

    const currentValue = vaurBalance > 0n ? await vault.previewRedeem(vaurBalance) : 0n;
    const normalizedCoverageRatioBps = normalizeCoverageRatioBps(coverageRatioBps, totalAssets);

    startTransition(() => {
      setPortfolio({
        balances: {
          vaur: ethers.formatUnits(vaurBalance, 18),
          usdc: ethers.formatUnits(usdcBalance, 6),
          usdt: ethers.formatUnits(usdtBalance, 6)
        },
        vault: {
          currentValueUsd: ethers.formatUnits(currentValue, 6),
          totalAssetsUsd: ethers.formatUnits(totalAssets, 6),
          totalSupply: ethers.formatUnits(totalSupply, 18),
          availableLiquidityUsd: ethers.formatUnits(liquidity, 6),
          coverageRatioBps: normalizedCoverageRatioBps
        }
      });
    });
  }

  async function connectWallet() {
    if (!window.ethereum) {
      setStatus({
        kind: "error",
        message: "Install MetaMask or another browser wallet to trade VAUR."
      });
      return;
    }

    try {
      setIsConnecting(true);
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();
      const account = await signer.getAddress();

      setWallet({
        account,
        provider,
        signer
      });

      await refreshPortfolio(provider, account);
      setStatus({
        kind: "success",
        message: "Wallet connected. Your balances and vault value are live."
      });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error.message || "Wallet connection failed."
      });
    } finally {
      setIsConnecting(false);
    }
  }

  function disconnectWallet() {
    setWallet({
      account: "",
      provider: null,
      signer: null
    });
    setPortfolio(EMPTY_PORTFOLIO);
    setStatus({
      kind: "neutral",
      message: ""
    });
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value
    }));
  }

  async function ensureAllowance(tokenContract, owner, spender, amount) {
    const allowance = await tokenContract.allowance(owner, spender);
    if (allowance >= amount) {
      return;
    }

    const approvalTx = await tokenContract.approve(spender, ethers.MaxUint256);
    setStatus({
      kind: "pending",
      message: "Approval submitted. Waiting for confirmation..."
    });
    await approvalTx.wait();
  }

  async function submitTrade() {
    if (!wallet.signer || !wallet.account) {
      setStatus({
        kind: "error",
        message: "Connect your wallet before trading."
      });
      return;
    }

    if (!form.amount || Number(form.amount) <= 0) {
      setStatus({
        kind: "error",
        message: "Enter a valid trade amount."
      });
      return;
    }

    if (form.side === "sell" && Number(form.amount) > Number(portfolio?.balances?.vaur || 0)) {
      setStatus({
        kind: "error",
        message: "You can't sell more than your vault balance."
      });
      return;
    }

    if (form.side === "buy") {
      const activeStableBalance = Number(form.asset === "USDT" ? portfolio?.balances?.usdt || 0 : portfolio?.balances?.usdc || 0);
      if (Number(form.amount) > activeStableBalance) {
        setStatus({
          kind: "error",
          message: `You can't buy with more than your ${form.asset} wallet balance.`
        });
        return;
      }
    }

    try {
      setIsSubmitting(true);
      await loadMarket({ showLoader: false });
      const stableAmount = ethers.parseUnits(form.amount, 6);
      const shareAmount = ethers.parseUnits(form.amount, 18);
      const vault = new ethers.Contract(appConfig.vaultAddress, vaultAbi, wallet.signer);

      if (form.side === "buy" && form.asset === "USDC") {
        const usdc = new ethers.Contract(appConfig.usdcAddress, erc20Abi, wallet.signer);
        await ensureAllowance(usdc, wallet.account, appConfig.vaultAddress, stableAmount);
        setStatus({
          kind: "pending",
          message: "USDC deposit submitted to the ERC-4626 vault..."
        });
        const tx = await vault.deposit(stableAmount, wallet.account);
        await tx.wait();
      }

      if (form.side === "sell" && form.asset === "USDC") {
        setStatus({
          kind: "pending",
          message: "Redeeming VAUR back into USDC..."
        });
        const tx = await vault.redeem(shareAmount, wallet.account, wallet.account);
        await tx.wait();
      }

      if (form.side === "buy" && form.asset === "USDT") {
        const usdt = new ethers.Contract(appConfig.usdtAddress, erc20Abi, wallet.signer);
        const router = new ethers.Contract(appConfig.routerAddress, routerAbi, wallet.signer);
        await ensureAllowance(usdt, wallet.account, appConfig.routerAddress, stableAmount);
        setStatus({
          kind: "pending",
          message: "Routing USDT into the gold vault..."
        });
        const tx = await router.buyWithUSDT(stableAmount, wallet.account);
        await tx.wait();
      }

      if (form.side === "sell" && form.asset === "USDT") {
        const shareToken = new ethers.Contract(appConfig.vaultAddress, erc20Abi, wallet.signer);
        const router = new ethers.Contract(appConfig.routerAddress, routerAbi, wallet.signer);
        await ensureAllowance(shareToken, wallet.account, appConfig.routerAddress, shareAmount);
        setStatus({
          kind: "pending",
          message: "Selling VAUR into USDT through the router..."
        });
        const tx = await router.sellToUSDT(shareAmount, wallet.account);
        await tx.wait();
      }

      await Promise.all([refreshPortfolio(), loadMarket({ showLoader: false })]);
      setStatus({
        kind: "success",
        message: "Trade confirmed on-chain."
      });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error.shortMessage || error.message || "Transaction failed."
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <div className="page-orb orb-a" />
        <div className="page-orb orb-b" />
        <div className="page-orb orb-c" />

        <main className="page-frame">
          <Header
            connected={connected}
            account={wallet.account}
            chainName={appConfig.chainName}
            onConnect={connectWallet}
            onDisconnect={disconnectWallet}
            isConnecting={isConnecting}
          />

          <MetricTicker market={market} portfolio={portfolio} connected={connected} chainName={appConfig.chainName} />

          <Routes>
            <Route
              path="/"
              element={
                <OverviewPage
                  connected={connected}
                  account={wallet.account}
                  market={market}
                  isMarketLoading={isMarketLoading}
                  isQuoteLoading={isQuoteLoading}
                  quote={quote}
                  portfolio={portfolio}
                  onConnect={connectWallet}
                />
              }
            />
            <Route
              path="/trade"
              element={
                <TradePage
                  connected={connected}
                  form={form}
                  market={market}
                  isMarketLoading={isMarketLoading}
                  isQuoteLoading={isQuoteLoading}
                  portfolio={portfolio}
                  quote={quote}
                  status={status}
                  busy={isSubmitting}
                  routerEnabled={routerEnabled}
                  onChange={updateForm}
                  onSubmit={submitTrade}
                />
              }
            />
            <Route
              path="/portfolio"
              element={
                <PortfolioPage
                  connected={connected}
                  account={wallet.account}
                  portfolio={portfolio}
                  market={market}
                  isMarketLoading={isMarketLoading}
                  onConnect={connectWallet}
                />
              }
            />
            <Route path="/vault" element={<VaultPage market={market} portfolio={portfolio} isMarketLoading={isMarketLoading} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <footer className="site-footer card">
            <div>
              <p className="eyebrow">VaultAurum</p>
              <h3>Designed as a deployable product shell for a tokenized gold protocol.</h3>
            </div>
            <p>
              ERC-4626 vault shares, live XAU pricing, USDC as the canonical asset, and a USDT router adapter for
              broader stablecoin access.
            </p>
          </footer>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
