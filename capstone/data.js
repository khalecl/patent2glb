// Plant Q measure cards and calculations, shared by the team page and the trainer page.
// Teaching dataset: energy savings sit inside ranges from the course sources; capital costs are illustrative.
window.CAP = (function () {
  const P = 1e6, EXP = 2e5, GASP = 4, ELP = 0.036, EFG = 0.0503, EFE = 0.46, ETS = 82.5;
  const BASE = { sec: 19.0, co2: 1.345 };
  // k: g = saves gas, e = saves electricity. g: GJ per tonne saved. c: capital, USD million. y0: earliest start. d: build years.
  const M = [
    { id: "leak", n: "Compressed-air leak programme", k: "e", g: 0.0017, c: 0.048, y0: 2027, d: 1, s: "Survey, repair, monthly routine" },
    { id: "ins", n: "DRI heater insulation renewal", k: "g", g: 0.042, c: 0.65, y0: 2027, d: 1, s: "Needs a shutdown window" },
    { id: "vsd", n: "Variable-speed drives on pumps and fans", k: "e", g: 0.0108, c: 0.60, y0: 2027, d: 1, s: "Harmonics study first" },
    { id: "burn", n: "Burner and reformer combustion control", k: "g", g: 0.42, c: 2.0, y0: 2027, d: 1, s: "Excess-air trim, O₂ analysers" },
    { id: "pc", n: "EAF post-combustion and foamy slag", k: "e", g: 0.144, c: 3.0, y0: 2027, d: 1, s: "About 40 kWh/t, operator training" },
    { id: "whr", n: "Reformer flue-gas heat recovery", k: "g", g: 0.80, c: 18.0, y0: 2028, d: 2, s: "Combustion-air preheat, long-lead items" },
    { id: "htr", n: "DRI process-gas heater upgrade", k: "g", g: 0.50, c: 12.0, y0: 2028, d: 2, s: "Replace at end of life" },
    { id: "hot", n: "Hot DRI charging to the EAF", k: "e", g: 0.432, c: 15.0, y0: 2028, d: 3, s: "About 120 kWh/t, transport system" }
  ];
  const usd = (m) => m.k === "g" ? m.g * P * GASP : (m.g / 0.0036) * P * ELP;
  const co2 = (m) => m.k === "g" ? m.g * EFG : (m.g / 0.0036) / 1000 * EFE;
  // pick: { id: startYear }. Returns the plan's results.
  function calc(pick, budget) {
    let cap = 0, dE = 0, dC = 0, dDir = 0; const late = [];
    M.forEach((m) => {
      const y = pick && pick[m.id]; if (!y) return;
      cap += m.c;
      if (+y + m.d - 1 > 2031) { late.push(m.id); return; }
      dE += m.g; dC += co2(m); if (m.k === "g") dDir += co2(m);
    });
    const sec = BASE.sec - dE, pct = dC / BASE.co2 * 100;
    return { sec, co2: BASE.co2 - dC, pct, cap, budget, late,
      cbam: dDir * ETS * EXP / 1e6, met: sec <= 17.1 + 1e-9 && pct >= 8 && cap <= budget + 1e-9 };
  }
  // Competition score out of 100: energy 35, CO2 25, budget 20 (all or nothing), trainer's mark for the answer 20.
  function score(r, ans) {
    const e = Math.max(0, Math.min(1, (BASE.sec - r.sec) / 1.9)) * 35;
    const c = Math.max(0, Math.min(1, r.pct / 8)) * 25;
    const b = r.cap <= r.budget + 1e-9 ? 20 : 0;
    const a = Math.max(0, Math.min(20, +ans || 0));
    return { e, c, b, a, total: e + c + b + a };
  }
  // Ranks teams: highest score first; ties go to the team that met all targets first, then lower capital.
  function rank(teams, judge, budget) {
    return Object.entries(teams || {}).map(([id, t]) => {
      const r = calc(t.pick || {}, budget), s = score(r, judge && judge[id]);
      return { id, t, r, s };
    }).sort((x, y) => y.s.total - x.s.total || (x.t.metAt || 9e15) - (y.t.metAt || 9e15) || x.r.cap - y.r.cap);
  }
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function session() {
    const q = new URLSearchParams(location.search).get("s");
    return (q || (window.CAP_CONFIG && CAP_CONFIG.defaultSession) || "class").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24) || "class";
  }
  function db() {
    const C = window.CAP_CONFIG;
    if (typeof firebase === "undefined" || !C || !C.firebase || !C.firebase.databaseURL) return null;
    if (!firebase.apps.length) firebase.initializeApp(C.firebase);
    return firebase.database();
  }
  return { M, BASE, usd, co2, calc, score, rank, esc, session, db };
})();
