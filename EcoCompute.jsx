import { useState, useCallback } from "react";

const REGION_DATA = {
  "swedencentral":      { name: "Sweden Central",       provider: "Azure", intensity: 8,   pue: 1.10, renewable: 99 },
  "southamerica-east1": { name: "Brazil / São Paulo",   provider: "GCP",   intensity: 74,  pue: 1.13, renewable: 85 },
  "europe-north1":      { name: "Finland / Hamina",     provider: "GCP",   intensity: 116, pue: 1.06, renewable: 97 },
  "ca-central-1":       { name: "Canada Central",       provider: "AWS",   intensity: 130, pue: 1.13, renewable: 82 },
  "us-west-2":          { name: "Oregon",               provider: "AWS",   intensity: 139, pue: 1.10, renewable: 77 },
  "europe-west1":       { name: "Belgium",              provider: "GCP",   intensity: 167, pue: 1.09, renewable: 55 },
  "eu-west-1":          { name: "Ireland",              provider: "AWS",   intensity: 288, pue: 1.10, renewable: 40 },
  "westeurope":         { name: "Netherlands",          provider: "Azure", intensity: 284, pue: 1.15, renewable: 40 },
  "us-central1":        { name: "Iowa",                 provider: "GCP",   intensity: 378, pue: 1.10, renewable: 33 },
  "us-east-1":          { name: "N. Virginia",          provider: "AWS",   intensity: 415, pue: 1.12, renewable: 20 },
  "ap-southeast-1":     { name: "Singapore",            provider: "AWS",   intensity: 431, pue: 1.25, renewable: 10 },
  "ap-northeast-1":     { name: "Tokyo",                provider: "AWS",   intensity: 506, pue: 1.20, renewable: 22 },
  "asia-east1":         { name: "Taiwan",               provider: "GCP",   intensity: 540, pue: 1.12, renewable: 5  },
};

const PROFILES = {
  serverless: { wpg: 2.5, idle: 0.00, label: "⚡ Serverless", desc: "Lambda / Cloud Run" },
  container:  { wpg: 3.5, idle: 0.20, label: "🐳 Container",  desc: "Docker / Kubernetes" },
  vm:         { wpg: 5.0, idle: 0.60, label: "🖥️ Virtual Machine", desc: "EC2 / Compute Engine" },
};

const PROVIDER_COLORS = { AWS: "#f97316", GCP: "#3b82f6", Azure: "#8b5cf6" };

function calc(regionCode, hours, memGB, computeType) {
  const rd = REGION_DATA[regionCode];
  const cp = PROFILES[computeType];
  const watts = cp.wpg * memGB * rd.pue * (1 + cp.idle);
  const kwh   = (watts * hours) / 1000;
  const co2g  = kwh * rd.intensity;
  const co2kg = co2g / 1000;
  const rate  = co2kg / Math.max(hours, 0.001);
  return {
    kwh: +kwh.toFixed(4), co2g: +co2g.toFixed(2), co2kg: +co2kg.toFixed(5),
    trees: +((co2kg / 21.77) * 365).toFixed(2),
    phones: +(kwh * 57).toFixed(1),
    rate,
    rating: rate < 0.002 ? "Excellent" : rate < 0.010 ? "Good" : rate < 0.030 ? "Moderate" : "High",
    ratingColor: rate < 0.002 ? "#22c55e" : rate < 0.010 ? "#eab308" : rate < 0.030 ? "#f97316" : "#ef4444",
    ratingIcon: rate < 0.002 ? "🟢" : rate < 0.010 ? "🟡" : rate < 0.030 ? "🟠" : "🔴",
    tip: rate < 0.002
      ? "Your workload is running very green — great region + compute choice!"
      : rate < 0.010
      ? "Consider moving to Finland or Sweden for another 40% reduction."
      : rate < 0.030
      ? "Switching to Serverless in this region cuts emissions by ~60%."
      : "Migrate to a renewable region AND use serverless for maximum impact.",
  };
}

export default function App() {
  const [region,  setRegion]  = useState("us-east-1");
  const [hours,   setHours]   = useState(24);
  const [mem,     setMem]     = useState(2);
  const [compute, setCompute] = useState("serverless");
  const [tab,     setTab]     = useState("calc");
  const [pulse,   setPulse]   = useState(false);

  const result = calc(region, +hours, +mem, compute);

  const compareData = useCallback(() =>
    Object.entries(REGION_DATA)
      .map(([code, rd]) => ({ code, ...rd, ...calc(code, +hours, +mem, compute) }))
      .sort((a, b) => a.co2kg - b.co2kg),
    [hours, mem, compute]
  );

  const vmResult = calc(region, +hours, +mem, "vm");
  const serverlessResult = calc(region, +hours, +mem, "serverless");
  const savedKg  = +(vmResult.co2kg - serverlessResult.co2kg).toFixed(5);
  const savedPct = +((savedKg / Math.max(vmResult.co2kg, 0.00001)) * 100).toFixed(1);

  const handleCalc = () => { setPulse(true); setTimeout(() => setPulse(false), 600); };
  const compared = compareData();
  const maxCarbon = compared[compared.length - 1].co2kg;

  const S = {
    root: {
      minHeight: "100vh",
      background: "linear-gradient(160deg, #020617 0%, #0a1628 60%, #071520 100%)",
      fontFamily: "'IBM Plex Mono', 'Courier New', monospace",
      color: "#e2e8f0",
    },
    header: {
      borderBottom: "1px solid #1e293b",
      padding: "16px 28px",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      background: "rgba(2,6,23,0.9)",
      position: "sticky", top: 0, zIndex: 20,
    },
    logo: {
      display: "flex", alignItems: "center", gap: 12,
    },
    logoIcon: {
      width: 38, height: 38, borderRadius: 10,
      background: "linear-gradient(135deg, #22c55e 0%, #15803d 100%)",
      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
    },
    logoText: { fontSize: 18, fontWeight: 800, letterSpacing: "0.04em" },
    logoSub: { fontSize: 9, color: "#475569", letterSpacing: "0.15em", marginTop: 1 },
    nav: { display: "flex", gap: 4 },
    body: { maxWidth: 1000, margin: "0 auto", padding: "32px 20px 60px" },
    card: {
      background: "#0c1a2e",
      border: "1px solid #1e2d40",
      borderRadius: 14, padding: "22px 24px",
    },
    label: { fontSize: 10, color: "#475569", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 7, display: "block" },
    select: {
      width: "100%", background: "#0f172a", border: "1px solid #2d3f55",
      borderRadius: 8, color: "#e2e8f0", padding: "10px 12px",
      fontSize: 12, fontFamily: "inherit", cursor: "pointer",
    },
    input: {
      width: "100%", background: "#0f172a", border: "1px solid #2d3f55",
      borderRadius: 8, color: "#e2e8f0", padding: "10px 12px",
      fontSize: 14, fontFamily: "inherit",
    },
    btn: (active) => ({
      padding: "7px 16px", borderRadius: 7, fontSize: 10,
      fontFamily: "inherit", letterSpacing: "0.1em", textTransform: "uppercase",
      cursor: "pointer", border: "none", fontWeight: 700, transition: "all 0.2s",
      background: active ? "#22c55e" : "#1e293b",
      color: active ? "#020617" : "#64748b",
    }),
    calcBtn: {
      width: "100%", padding: "13px", background: "linear-gradient(135deg, #22c55e, #15803d)",
      color: "#020617", border: "none", borderRadius: 10, fontSize: 12,
      fontFamily: "inherit", fontWeight: 800, letterSpacing: "0.1em",
      cursor: "pointer", textTransform: "uppercase", marginTop: 20,
      transform: pulse ? "scale(0.97)" : "scale(1)", transition: "transform 0.15s",
    },
    metricCard: (accent) => ({
      background: "#0c1a2e", border: `1px solid ${accent}22`,
      borderRadius: 12, padding: "18px 20px",
      transition: "border-color 0.3s",
    }),
    metricLabel: { fontSize: 9, color: "#475569", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 8 },
    metricVal: (color) => ({ fontSize: 28, fontWeight: 800, color, letterSpacing: "-0.02em" }),
    metricSub: { fontSize: 10, color: "#475569", marginTop: 3 },
    grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 },
    grid4: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 14 },
  };

  const NavBtn = ({ id, label }) => (
    <button onClick={() => setTab(id)} style={S.btn(tab === id)}>{label}</button>
  );

  return (
    <div style={S.root}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700;800&display=swap" rel="stylesheet" />
      <style>{`
        * { box-sizing: border-box; margin: 0; }
        select:focus, input:focus { outline: 1px solid #22c55e; outline-offset: 1px; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:translateY(0) } }
        .fade { animation: fadeUp 0.35s ease; }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
      `}</style>

      {/* Header */}
      <header style={S.header}>
        <div style={S.logo}>
          <div style={S.logoIcon}>🌿</div>
          <div>
            <div style={S.logoText}>ECO<span style={{ color: "#22c55e" }}>COMPUTE</span></div>
            <div style={S.logoSub}>SERVERLESS CARBON TRACKER · SDG 13</div>
          </div>
        </div>
        <div style={S.nav}>
          <NavBtn id="calc"    label="Calculator" />
          <NavBtn id="compare" label="Compare Regions" />
          <NavBtn id="savings" label="Savings" />
          <NavBtn id="about"   label="About" />
        </div>
      </header>

      <div style={S.body}>

        {/* ── CALCULATOR ── */}
        {tab === "calc" && (
          <div className="fade">
            <div style={{ textAlign: "center", marginBottom: 32 }}>
              <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>
                Cloud Carbon <span style={{ color: "#22c55e" }}>Calculator</span>
              </h1>
              <p style={{ color: "#475569", fontSize: 12, marginTop: 6 }}>
                Measure CO₂ emissions from any cloud workload · Powered by electricityMap grid data
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 20 }}>
              {/* Input panel */}
              <div style={S.card}>
                <div style={{ fontSize: 11, color: "#22c55e", letterSpacing: "0.1em", marginBottom: 18, fontWeight: 700 }}>WORKLOAD PARAMETERS</div>

                <label style={S.label}>Cloud Region
                  <select value={region} onChange={e => setRegion(e.target.value)} style={{ ...S.select, marginTop: 6 }}>
                    {Object.entries(REGION_DATA).map(([code, rd]) => (
                      <option key={code} value={code}>[{rd.provider}] {rd.name}</option>
                    ))}
                  </select>
                </label>

                <div style={{ marginTop: 16 }}>
                  <span style={S.label}>Compute Architecture</span>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {Object.entries(PROFILES).map(([key, p]) => (
                      <button key={key} onClick={() => setCompute(key)} style={{
                        padding: "10px 14px", borderRadius: 8, border: `1px solid ${compute === key ? "#22c55e" : "#1e2d40"}`,
                        background: compute === key ? "#0d2b1a" : "#0f172a",
                        color: compute === key ? "#22c55e" : "#64748b",
                        fontFamily: "inherit", fontSize: 11, cursor: "pointer", textAlign: "left",
                        display: "flex", justifyContent: "space-between", fontWeight: compute === key ? 700 : 400,
                      }}>
                        <span>{p.label}</span>
                        <span style={{ color: "#475569", fontSize: 10 }}>{p.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16 }}>
                  <div>
                    <span style={S.label}>Uptime (hours)</span>
                    <input type="number" min={0.1} max={8760} step={1} value={hours}
                      onChange={e => setHours(e.target.value)} style={S.input} />
                  </div>
                  <div>
                    <span style={S.label}>Memory (GB)</span>
                    <input type="number" min={0.1} max={256} step={0.5} value={mem}
                      onChange={e => setMem(e.target.value)} style={S.input} />
                  </div>
                </div>

                <button onClick={handleCalc} style={S.calcBtn}>⚡ Calculate Emissions</button>

                <div style={{ marginTop: 14, padding: "10px 14px", background: "#0f172a", borderRadius: 8, border: "1px solid #1e2d40" }}>
                  <div style={{ fontSize: 10, color: "#475569", marginBottom: 6 }}>REGION PROFILE</div>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11, color: PROVIDER_COLORS[REGION_DATA[region].provider] }}>
                      {REGION_DATA[region].provider}
                    </span>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {REGION_DATA[region].intensity} gCO₂/kWh
                    </span>
                    <span style={{ fontSize: 11, color: "#22c55e" }}>
                      {REGION_DATA[region].renewable}% renewable
                    </span>
                    <span style={{ fontSize: 11, color: "#f97316" }}>
                      PUE {REGION_DATA[region].pue}
                    </span>
                  </div>
                </div>
              </div>

              {/* Results panel */}
              <div>
                <div style={{ ...S.grid2 }}>
                  <div style={S.metricCard(result.ratingColor)}>
                    <div style={S.metricLabel}>CO₂ Emitted</div>
                    <div style={S.metricVal(result.ratingColor)}>
                      {result.co2kg < 0.001 ? `${result.co2g}g` : `${result.co2kg}kg`}
                    </div>
                    <div style={S.metricSub}>carbon dioxide equivalent</div>
                  </div>
                  <div style={S.metricCard("#3b82f6")}>
                    <div style={S.metricLabel}>Energy Used</div>
                    <div style={S.metricVal("#3b82f6")}>{result.kwh} <span style={{ fontSize: 14 }}>kWh</span></div>
                    <div style={S.metricSub}>electricity consumed</div>
                  </div>
                </div>

                <div style={{ ...S.grid2 }}>
                  <div style={S.metricCard("#22c55e")}>
                    <div style={S.metricLabel}>🌲 Tree Absorption</div>
                    <div style={S.metricVal("#22c55e")}>{result.trees}</div>
                    <div style={S.metricSub}>days for 1 tree to absorb this</div>
                  </div>
                  <div style={S.metricCard("#a78bfa")}>
                    <div style={S.metricLabel}>📱 Phone Charges</div>
                    <div style={S.metricVal("#a78bfa")}>{result.phones}</div>
                    <div style={S.metricSub}>smartphone charges equivalent</div>
                  </div>
                </div>

                <div style={{ ...S.card, borderColor: `${result.ratingColor}33` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: 22 }}>{result.ratingIcon}</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: result.ratingColor }}>{result.rating} Rating</div>
                      <div style={{ fontSize: 9, color: "#475569", letterSpacing: "0.1em" }}>SUSTAINABILITY ASSESSMENT</div>
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: "#64748b", lineHeight: 1.7, margin: 0 }}>{result.tip}</p>
                </div>

                <div style={{ ...S.card, marginTop: 14, background: "#050d1a", border: "1px solid #0f2236" }}>
                  <div style={{ fontSize: 10, color: "#22c55e", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 10 }}>CALCULATION BREAKDOWN</div>
                  <div style={{ fontSize: 11, color: "#475569", lineHeight: 2 }}>
                    <div>watts = {PROFILES[compute].wpg} W/GB × {mem} GB × {REGION_DATA[region].pue} PUE × (1 + {PROFILES[compute].idle}) = <span style={{ color: "#94a3b8" }}>{+(PROFILES[compute].wpg * mem * REGION_DATA[region].pue * (1 + PROFILES[compute].idle)).toFixed(2)}W</span></div>
                    <div>kWh = watts × {hours}h ÷ 1000 = <span style={{ color: "#94a3b8" }}>{result.kwh} kWh</span></div>
                    <div>CO₂ = {result.kwh} × {REGION_DATA[region].intensity} gCO₂/kWh = <span style={{ color: result.ratingColor }}>{result.co2g} gCO₂eq</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── COMPARE ── */}
        {tab === "compare" && (
          <div className="fade">
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>
                Region <span style={{ color: "#22c55e" }}>Comparison</span>
              </h1>
              <p style={{ color: "#475569", fontSize: 12, marginTop: 6 }}>
                Same workload · {hours}h · {mem}GB · {compute} — ranked from greenest to highest
              </p>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", justifyContent: "center" }}>
              {Object.entries(PROFILES).map(([key, p]) => (
                <button key={key} onClick={() => setCompute(key)} style={S.btn(compute === key)}>{p.label}</button>
              ))}
            </div>

            <div style={S.card}>
              {compared.map((r, i) => {
                const pct = Math.max(2, (r.co2kg / maxCarbon) * 100);
                const isGreenest = i === 0;
                const isDirty = i === compared.length - 1;
                return (
                  <div key={r.code} style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {isGreenest && <span style={{ fontSize: 10, background: "#14532d", color: "#22c55e", padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>GREENEST</span>}
                        {isDirty && <span style={{ fontSize: 10, background: "#450a0a", color: "#ef4444", padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>HIGHEST</span>}
                        <span style={{ fontSize: 11, color: "#94a3b8" }}>{r.name}</span>
                        <span style={{ fontSize: 10, color: PROVIDER_COLORS[r.provider], fontWeight: 700 }}>{r.provider}</span>
                        <span style={{ fontSize: 10, color: "#475569" }}>{r.renewable}% 🌱</span>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: r.ratingColor }}>{r.co2kg} kg</span>
                    </div>
                    <div style={{ background: "#0f172a", borderRadius: 5, height: 8, overflow: "hidden" }}>
                      <div style={{
                        width: `${pct}%`, height: 8, borderRadius: 5,
                        background: `linear-gradient(90deg, ${PROVIDER_COLORS[r.provider]}aa, ${PROVIDER_COLORS[r.provider]})`,
                        transition: "width 0.8s cubic-bezier(.4,0,.2,1)",
                      }} />
                    </div>
                  </div>
                );
              })}

              <div style={{
                marginTop: 20, padding: "14px 18px", background: "#041a10",
                border: "1px solid #14532d", borderRadius: 10,
              }}>
                <span style={{ fontSize: 11, color: "#64748b" }}>💡 Switching from <strong style={{ color: "#ef4444" }}>{compared[compared.length-1].name}</strong> → <strong style={{ color: "#22c55e" }}>{compared[0].name}</strong> saves </span>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#22c55e" }}>
                  {(maxCarbon - compared[0].co2kg).toFixed(5)} kg CO₂
                </span>
                <span style={{ fontSize: 11, color: "#64748b" }}> — a </span>
                <span style={{ fontSize: 14, fontWeight: 800, color: "#22c55e" }}>
                  {(((maxCarbon - compared[0].co2kg) / maxCarbon) * 100).toFixed(0)}% reduction
                </span>
                <span style={{ fontSize: 11, color: "#64748b" }}> with zero code changes.</span>
              </div>
            </div>
          </div>
        )}

        {/* ── SAVINGS ── */}
        {tab === "savings" && (
          <div className="fade">
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>
                VM → Serverless <span style={{ color: "#22c55e" }}>Savings</span>
              </h1>
              <p style={{ color: "#475569", fontSize: 12, marginTop: 6 }}>
                Quantify the carbon benefit of migrating from Virtual Machines to Serverless
              </p>
            </div>

            <div style={{ ...S.card, marginBottom: 20 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
                <div>
                  <span style={S.label}>Region</span>
                  <select value={region} onChange={e => setRegion(e.target.value)} style={S.select}>
                    {Object.entries(REGION_DATA).map(([code, rd]) => (
                      <option key={code} value={code}>[{rd.provider}] {rd.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <span style={S.label}>Uptime (hours)</span>
                  <input type="number" value={hours} onChange={e => setHours(e.target.value)} style={S.input} />
                </div>
                <div>
                  <span style={S.label}>Memory (GB)</span>
                  <input type="number" value={mem} onChange={e => setMem(e.target.value)} style={S.input} />
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: 16, alignItems: "center", marginBottom: 20 }}>
              <div style={{ ...S.card, borderColor: "#ef444444" }}>
                <div style={{ fontSize: 10, color: "#ef4444", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 12 }}>🖥️ VIRTUAL MACHINE</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: "#ef4444" }}>{vmResult.co2kg}<span style={{ fontSize: 14 }}> kg</span></div>
                <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>CO₂ emitted</div>
                <div style={{ marginTop: 12, fontSize: 11, color: "#64748b" }}>
                  <div>Energy: {vmResult.kwh} kWh</div>
                  <div>60% idle waste factor</div>
                </div>
              </div>

              <div style={{ textAlign: "center", fontSize: 28, color: "#22c55e", fontWeight: 800 }}>→</div>

              <div style={{ ...S.card, borderColor: "#22c55e44" }}>
                <div style={{ fontSize: 10, color: "#22c55e", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 12 }}>⚡ SERVERLESS</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: "#22c55e" }}>{serverlessResult.co2kg}<span style={{ fontSize: 14 }}> kg</span></div>
                <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>CO₂ emitted</div>
                <div style={{ marginTop: 12, fontSize: 11, color: "#64748b" }}>
                  <div>Energy: {serverlessResult.kwh} kWh</div>
                  <div>Zero idle waste</div>
                </div>
              </div>
            </div>

            <div style={{ ...S.card, background: "#041a10", border: "1px solid #14532d" }}>
              <div style={{ fontSize: 11, color: "#22c55e", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 16 }}>💚 SAVINGS SUMMARY</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
                {[
                  { label: "CO₂ Saved", value: `${savedKg} kg`, color: "#22c55e" },
                  { label: "Reduction", value: `${savedPct}%`, color: "#22c55e" },
                  { label: "Tree Days", value: `${+((savedKg / 21.77) * 365).toFixed(2)}`, color: "#86efac" },
                  { label: "Phone Charges", value: `${+((vmResult.kwh - serverlessResult.kwh) * 57).toFixed(0)}`, color: "#86efac" },
                ].map(m => (
                  <div key={m.label}>
                    <div style={{ fontSize: 9, color: "#475569", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>{m.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: m.color }}>{m.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── ABOUT ── */}
        {tab === "about" && (
          <div className="fade" style={{ maxWidth: 720, margin: "0 auto" }}>
            <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 6 }}>About <span style={{ color: "#22c55e" }}>EcoCompute</span></h1>
            <p style={{ color: "#475569", fontSize: 12, marginBottom: 32 }}>A cloud-native sustainability tool addressing UN SDG 13 · Climate Action</p>

            {[
              { icon: "🌍", title: "The Problem", body: "Data centres consume ~200 TWh/year globally — 1% of world electricity. The same code running in different regions can emit 60× more CO₂. EcoCompute makes these invisible costs visible to developers." },
              { icon: "⚡", title: "Why Serverless?", body: "VMs run at ~30% utilisation — 70% idle waste. Serverless functions run only when invoked, achieving near-perfect utilisation. EcoCompute shows this can reduce emissions by 50–80% for the same workload." },
              { icon: "📐", title: "Methodology", body: "Carbon = Power × Grid Intensity. Power accounts for memory allocation, PUE (data-centre overhead efficiency), and idle fraction per compute type. Grid intensity data from electricityMap 2023 averages." },
              { icon: "🏗️", title: "Architecture", body: "React.js frontend on Vercel (free). Python Flask API in Docker on Google Cloud Run (free tier: 2M req/month). CI/CD via GitHub Actions. Full cloud-native, zero-cost deployment." },
            ].map(s => (
              <div key={s.title} style={{ ...S.card, marginBottom: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#e2e8f0", marginBottom: 8 }}>{s.icon} {s.title}</div>
                <p style={{ fontSize: 12, color: "#64748b", lineHeight: 1.75, margin: 0 }}>{s.body}</p>
              </div>
            ))}

            <div style={{ ...S.card, background: "#050d1a", marginTop: 20 }}>
              <div style={{ fontSize: 10, color: "#475569", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 12 }}>TECH STACK</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {["Python 3.12 · Flask", "React 18", "Docker (multi-stage)", "Google Cloud Run", "Vercel", "GitHub Actions", "IBM Plex Mono", "SDG 13"].map(t => (
                  <span key={t} style={{ padding: "5px 11px", background: "#1e293b", borderRadius: 6, fontSize: 11, color: "#94a3b8", fontWeight: 600 }}>{t}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
