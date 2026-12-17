// ============================================================
//  wartime ($WARTIME) on Ethereum
//  Fill in X_URL / TELEGRAM_URL when the social links are ready.
//  Empty social links stay hidden automatically.
// ============================================================
const CONFIG = {
  CONTRACT_ADDRESS: "0xf64ca2d3860514e3fea787d0aa94dcd9d3beb759",
  X_URL: "https://x.com/wartimeth",
  TELEGRAM_URL: ""
};

(function () {
  const CA = (CONFIG.CONTRACT_ADDRESS || "").trim();
  const hasCA = /^0x[a-fA-F0-9]{40}$/.test(CA);
  const LINKS = hasCA ? {
    buy: "https://app.uniswap.org/swap?chain=ethereum&inputCurrency=ETH&outputCurrency=" + CA,
    chart: "https://dexscreener.com/ethereum/" + CA,
    scan: "https://etherscan.io/token/" + CA
  } : null;
  const API = hasCA ? "https://api.dexscreener.com/tokens/v1/ethereum/" + CA : null;

  if (location.search.includes("shot")) document.documentElement.classList.add("shot");

  const toast = document.getElementById("toast");
  let toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  // Contract address
  const caEls = [document.getElementById("ca-val"), ...document.querySelectorAll("[data-ca-mirror]")].filter(Boolean);
  caEls.forEach(el => {
    el.textContent = hasCA ? CA : "Contract Address Coming Soon";
    el.classList.toggle("placeholder", !hasCA);
  });

  // Buy / Chart / Explorer
  [["[data-buy]", "buy"], ["[data-chart]", "chart"], ["[data-scan]", "scan"]].forEach(([sel, key]) => {
    document.querySelectorAll(sel).forEach(a => {
      if (hasCA) { a.href = LINKS[key]; a.target = "_blank"; a.rel = "noopener"; }
      else { a.addEventListener("click", e => { e.preventDefault(); showToast("Coming soon"); }); }
    });
  });

  // Copy
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      try {
        const t = document.createElement("textarea");
        t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select();
        const ok = document.execCommand("copy"); t.remove(); return ok;
      } catch (e2) { return false; }
    }
  }
  document.querySelectorAll(".copy").forEach(btn => btn.addEventListener("click", async () => {
    if (!hasCA) { showToast("Contract address coming soon"); return; }
    const ok = await copyText(CA);
    if (!ok) { showToast("Copy failed"); return; }
    btn.classList.add("ok");
    const s = btn.querySelector("span"); if (s) s.textContent = "Copied";
    showToast("Contract address copied");
    setTimeout(() => { btn.classList.remove("ok"); if (s) s.textContent = "Copy"; }, 1600);
  }));

  // Socials: hidden until a real link exists
  const socials = { x: (CONFIG.X_URL || "").trim(), telegram: (CONFIG.TELEGRAM_URL || "").trim() };
  let anySocial = false;
  document.querySelectorAll("[data-social]").forEach(el => {
    const u = socials[el.dataset.social];
    if (u && /^https?:\/\//i.test(u)) { el.href = u; el.target = "_blank"; el.rel = "noopener"; el.hidden = false; anySocial = true; }
    else { el.hidden = true; el.removeAttribute("href"); }
  });
  document.querySelectorAll("[data-socials-wrap]").forEach(w => { w.hidden = !anySocial; });

  // Ticker
  const ticker = document.getElementById("ticker");
  if (ticker) {
    const phrases = ["put on the wartime pfp", "we are not selling", "hold the line", "peacetime is over", "born to war", "$WARTIME on ethereum"];
    const eth = '<svg aria-hidden="true"><use href="#i-eth"/></svg>';
    const one = phrases.map(p => "<span>" + p + eth + "</span>").join("");
    ticker.innerHTML = one + one;
  }

  // Live stats (Dexscreener)
  const stateEl = document.getElementById("stats-state");
  const setStat = (k, v, cls) => {
    const el = document.querySelector('[data-stat="' + k + '"]');
    if (!el) return;
    el.textContent = v;
    el.className = "s-v" + (cls ? " " + cls : "");
  };
  const fmtUsd = n => {
    n = Number(n);
    if (!isFinite(n)) return "\u2014";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    if (n >= 1) return "$" + n.toFixed(2);
    if (n >= 0.0001) return "$" + n.toFixed(6);
    return "$" + n.toPrecision(3);
  };
  async function loadStats() {
    if (!hasCA) { if (stateEl) stateEl.textContent = "Live on Launch"; return; }
    try {
      const r = await fetch(API, { cache: "no-store" });
      const pairs = await r.json();
      if (!Array.isArray(pairs) || !pairs.length) { if (stateEl) stateEl.textContent = "Awaiting pool"; return; }
      const own = pairs.filter(x => x.chainId === "ethereum" && x.baseToken && x.baseToken.address.toLowerCase() === CA.toLowerCase());
      if (!own.length) { if (stateEl) stateEl.textContent = "Awaiting pool"; return; }
      const p = own.slice().sort((a, b) => ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0))[0];
      if (p.priceUsd != null) setStat("price", fmtUsd(p.priceUsd));
      const mc = p.marketCap != null ? p.marketCap : p.fdv;
      if (mc != null) setStat("mcap", fmtUsd(mc));
      if (p.liquidity && p.liquidity.usd != null) setStat("liq", fmtUsd(p.liquidity.usd));
      if (p.volume && p.volume.h24 != null) setStat("vol", fmtUsd(p.volume.h24));
      const c = p.priceChange && p.priceChange.h24;
      if (c != null) setStat("chg", (c > 0 ? "+" : "") + Number(c).toFixed(1) + "%", c >= 0 ? "up" : "down");
      if (stateEl) { stateEl.textContent = "Live from Dexscreener"; stateEl.classList.add("on"); }
    } catch (e) {
      if (stateEl && !stateEl.classList.contains("on")) stateEl.textContent = "Stats unavailable";
    }
  }
  loadStats();
  setInterval(loadStats, 30000);

  // Mobile menu
  const burger = document.getElementById("burger");
  const menu = document.getElementById("mobile-menu");
  if (burger && menu) {
    burger.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      burger.setAttribute("aria-expanded", String(open));
    });
    menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
      menu.hidden = true; burger.setAttribute("aria-expanded", "false");
    }));
  }

  const nav = document.getElementById("nav");
  const onScroll = () => nav && nav.classList.toggle("scrolled", window.scrollY > 10);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !document.documentElement.classList.contains("shot")) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add("in"));
  }

  const y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
})();
