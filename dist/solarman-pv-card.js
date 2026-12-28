/* Solarman PV Card - Home Assistant Lovelace card for Deye inverters (Solarman integration).
   https://github.com/yaqjav/solarman-pv-card  |  MIT License
   Minimal config:
     type: custom:solarman-pv-card
     prefix: deye_inverter        # common part of your Solarman entity ids
   Options: title, language (pl|en), batteries (number), default_soc (number) */
const DEAD = 30; // W: flows below this are treated as zero
const DEFAULT_PREFIX = "deye_inverter";
const DEFAULT_SOC = 30; // % used when neither inverter programs nor battery_low_soc are available
const MAX_BATTERIES = 8;

const I18N = {
  en: {
    title: "Solar PV", live: "live", nodata: "no data from the inverter", aria: "Energy flow",
    pv: "Panels", grid: "Grid", load: "Home", battery: "Battery", batteryN: "Battery {n}",
    importing: "importing", exporting: "exporting", gridDown: "grid down", idle: "idle",
    charging: "charging", discharging: "discharging",
    pillGridDown: "Grid down, home on battery/PV", pillImport: "Drawing {w} from the grid",
    pillExport: "Exporting {w} to the grid", pillGridIdle: "Grid: neither importing nor exporting",
    chargeSrc: { pv: "from PV", grid: "from the grid", both: "from PV and the grid" },
    pillCharge: "Charging the battery {src}", pillDischarge: "Battery powers the home", pillDischargeExport: "Battery powers the home and the grid",
    toFull: "About {t} to full", toSoc: "About {t} to {x}%", overDay: "over a day", cycles: "cycles",
    day: { today_production: "Production", today_load_consumption: "Home usage", today_energy_import: "Imported",
      today_energy_export: "Exported", today_battery_charge: "To battery", today_battery_discharge: "From battery" },
    today: "today", cardName: "Solarman PV Card", cardDesc: "Energy flow and batteries for Deye inverters (Solarman integration)",
  },
  pl: {
    title: "Fotowoltaika", live: "na żywo", nodata: "brak danych z falownika", aria: "Przepływ energii",
    pv: "Panele", grid: "Sieć", load: "Dom", battery: "Bateria", batteryN: "Bateria {n}",
    importing: "pobór", exporting: "oddajemy", gridDown: "brak sieci", idle: "czuwa",
    charging: "ładuje", discharging: "oddaje",
    pillGridDown: "Brak sieci, dom na własnym zasilaniu", pillImport: "Ciągniemy z sieci {w}",
    pillExport: "Oddajemy do sieci {w}", pillGridIdle: "Sieć: nic nie bierzemy ani nie oddajemy",
    chargeSrc: { pv: "z PV", grid: "z sieci", both: "z PV i z sieci" },
    pillCharge: "Ładujemy baterię {src}", pillDischarge: "Bateria zasila dom", pillDischargeExport: "Bateria zasila dom i sieć",
    toFull: "Do pełna ok. {t}", toSoc: "Do {x}% ok. {t}", overDay: "ponad dobę", cycles: "cykli",
    day: { today_production: "Produkcja", today_load_consumption: "Zużycie domu", today_energy_import: "Pobrane z sieci",
      today_energy_export: "Oddane do sieci", today_battery_charge: "Do baterii", today_battery_discharge: "Z baterii" },
    today: "dziś", cardName: "Solarman PV Card", cardDesc: "Przepływy energii i baterie falowników Deye (integracja Solarman)",
  },
};
const pickLang = (cfgLang, hassLang) => {
  const l = String(cfgLang || hassLang || "en").toLowerCase().slice(0, 2);
  return I18N[l] ? l : "en";
};
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);

const CSS = `
:host{display:block}
ha-card,.card{display:block;overflow:hidden;border-radius:20px;padding:16px;color:#eef4ff;font-family:var(--paper-font-body1_-_font-family,system-ui,sans-serif);
 background:radial-gradient(120% 80% at 50% 0%,#1c3054 0%,#0d1526 70%)}
.head{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:17px}
.live{font-size:12px;font-weight:400;color:#8fa3c4}.live.bad{color:#ff8a8a}
.pills{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.pill{padding:6px 12px;border-radius:99px;font-size:13px;font-weight:600;background:#ffffff14}
svg{width:100%;height:auto;display:block;max-width:520px;margin:auto}
text{fill:#eef4ff;text-anchor:middle}
.lbl{font-size:11px;fill:#8fa3c4}.val{font-size:15px;font-weight:700}.ico{font-size:22px}
.node{cursor:pointer}.node circle{fill:#111d33;stroke-width:2.5}
.wire{fill:none;stroke:#ffffff1a;stroke-width:3}
.flow{fill:none;stroke-width:6;stroke-linecap:round;stroke-dasharray:0.1 17;opacity:0;animation:run 1.2s linear infinite}
.flow.on{opacity:1}.flow.rev{animation-direction:reverse}
@keyframes run{to{stroke-dashoffset:-17.1}}
.bats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:6px}
.bat{background:#ffffff0d;border-radius:14px;padding:10px;cursor:pointer}
.bat b{font-size:20px}.bat small{display:block;color:#8fa3c4;font-size:11px;margin-top:2px}
.bar{position:relative;height:14px;border-radius:7px;background:#ffffff17;overflow:hidden;margin:6px 0}
.fill{height:100%;border-radius:7px;transition:width .8s}
.bar.chg .fill::after,.bar.dis .fill::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffff99 50%,transparent 70%);animation:shine 1.6s linear infinite}
.bar.dis .fill::after{animation-direction:reverse}
@keyframes shine{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.day{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.day div{background:#ffffff0d;border-radius:12px;padding:8px;text-align:center;font-size:11px;color:#8fa3c4;cursor:pointer}
.day b{display:block;color:#eef4ff;font-size:15px}
@media (prefers-reduced-motion:reduce){.flow,.fill::after{animation:none!important}}
`;
const NODES = { // id: [x, y, icon, i18n label key, color, entity key]
  pv: [180, 48, "\u2600\uFE0F", "pv", "#ffc53d", "pv_power"],
  grid: [56, 160, "\u26A1", "grid", "#7aa7ff", "grid_power"],
  load: [304, 160, "\uD83C\uDFE0", "load", "#c792ff", "load_power"],
  batt: [180, 272, "\uD83D\uDD0B", "battery", "#4ade80", "battery"],
};
// every wire starts at a node and ends at the inverter (DEYE); .rev = from the inverter to the node
const WIRES = { pv: "M180 86 L180 134", grid: "M94 160 L154 160", load: "M266 160 L206 160", batt: "M180 234 L180 186" };
const DAY = ["today_production", "today_load_consumption", "today_energy_import", "today_energy_export", "today_battery_charge", "today_battery_discharge"];

class SolarmanPvCard extends HTMLElement {
  setConfig(c) {
    this.cfg = { prefix: DEFAULT_PREFIX, ...c };
    if (this.shadowRoot) this.shadowRoot.innerHTML = "";
    this.built = false; this.lastPills = null;
  }
  getCardSize() { return 10; }
  getGridOptions() { return { columns: 12, rows: "auto" }; }
  static getStubConfig() { return { prefix: DEFAULT_PREFIX }; }

  get lang() { return pickLang(this.cfg.language, this._hass?.locale?.language || this._hass?.language); }
  get t() { return I18N[this.lang]; }
  get locale() { return this.lang === "pl" ? "pl-PL" : "en-US"; }
  fmt(v, d = 1) { return v === null || v === undefined ? "\u2013" : v.toLocaleString(this.locale, { minimumFractionDigits: d, maximumFractionDigits: d }); }
  W(v) { return v === null || v === undefined ? "\u2013" : Math.abs(v) >= 1000 ? this.fmt(Math.abs(v) / 1000, 2) + " kW" : Math.round(Math.abs(v)) + " W"; }
  HM(h) { const m = Math.round(h * 60); return m >= 1440 ? this.t.overDay : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; }

  eid(k, dom = "sensor") { return `${dom}.${this.cfg.prefix}_${k}`; }
  state(k, dom = "sensor") { return this._hass.states[this.eid(k, dom)]?.state; }
  num(k, dom = "sensor") { const v = parseFloat(this.state(k, dom)); return Number.isFinite(v) ? v : null; }
  more(id) { this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id }, bubbles: true, composed: true })); }

  // Number of battery packs: config "batteries", else count sensor.<prefix>_battery_1..N present in HA
  batteryCount() {
    const n = parseInt(this.cfg.batteries, 10);
    if (Number.isFinite(n) && n >= 0) return Math.min(n, MAX_BATTERIES);
    let c = 0;
    for (let i = 1; i <= MAX_BATTERIES; i++) if (this._hass.states[this.eid(`battery_${i}`)]) c = i;
    return c;
  }
  // SOC threshold the battery discharges to: current inverter program -> battery_low_soc -> default_soc -> 30
  floorSoc() {
    const t = new Date().toTimeString().slice(0, 8);
    const prog = [1, 2, 3, 4, 5, 6].map(i => ({ time: this.state(`program_${i}_time`, "time"), soc: parseFloat(this.state(`program_${i}_soc`, "number")) }))
      .filter(p => typeof p.time === "string" && /^\d\d:\d\d/.test(p.time) && !isNaN(p.soc)).sort((a, b) => a.time.localeCompare(b.time));
    const cur = prog.filter(p => p.time <= t).pop() || prog[prog.length - 1]; // before the first program: the last one of the previous day
    if (cur) return cur.soc;
    for (const dom of ["number", "sensor"]) { const v = this.num("battery_low_soc", dom); if (v !== null) return v; }
    const d = parseFloat(this.cfg.default_soc);
    return Number.isFinite(d) ? d : DEFAULT_SOC;
  }

  set hass(h) {
    this._hass = h;
    const n = this.batteryCount();
    if (!this.built || n !== this.nBat) this.build(n);
    this.update();
  }
  build(nBat) {
    const t = this.t, r = this.shadowRoot || this.attachShadow({ mode: "open" });
    this.nBat = nBat; this.built = true; this.lastPills = null;
    const node = ([id, [x, y, ico, key, col, ent]]) => `<g class="node" data-e="${ent}"><circle cx="${x}" cy="${y}" r="38" stroke="${col}"/>
      <text class="ico" x="${x}" y="${y - 8}">${ico}</text><text class="val" id="v-${id}" x="${x}" y="${y + 13}">\u2013</text><text class="lbl" id="l-${id}" x="${x}" y="${y + 27}">${t[key]}</text></g>`;
    const bats = Array.from({ length: nBat }, (_, k) => k + 1).map(i => `<div class="bat" data-e="battery_${i}"><span>${nBat > 1 ? fill(t.batteryN, { n: i }) : t.battery}</span> <b id="s-${i}"></b>
        <div class="bar" id="bar-${i}"><div class="fill" id="fill-${i}"></div></div><span id="p-${i}"></span><small id="d-${i}"></small></div>`).join("");
    r.innerHTML = `<style>${CSS}</style><ha-card class="card">
      <div class="head"><span id="title"></span><span class="live" id="live"></span></div><div class="pills" id="pills"></div>
      <svg viewBox="0 0 360 318" role="img" aria-label="${t.aria}">
      ${Object.entries(WIRES).map(([id, d]) => `<path class="wire" d="${d}"/><path class="flow" id="f-${id}" d="${d}" stroke="${NODES[id][4]}"/>`).join("")}
      <rect x="154" y="134" width="52" height="52" rx="14" fill="#111d33" stroke="#ffffff33"/><text class="val" x="180" y="158">DEYE</text><text class="lbl" id="temp" x="180" y="174"></text>
      ${Object.entries(NODES).map(node).join("")}</svg>
      ${nBat ? `<div class="bats">${bats}</div>` : ""}
      <div class="day">${DAY.map(k => `<div data-e="${k}"><b id="day-${k}"></b>${t.day[k]} ${t.today}</div>`).join("")}</div></ha-card>`;
    r.querySelectorAll("[data-e]").forEach(el => el.addEventListener("click", () => this.more(this.eid(el.dataset.e))));
  }
  update() {
    const $ = (id) => this.shadowRoot.getElementById(id), t = this.t, W = (v) => this.W(v);
    const pv = this.num("pv_power"), grid = this.num("grid_power"), load = this.num("load_power"), batt = this.num("battery_power"), soc = this.num("battery");
    const link = this.state("connection", "binary_sensor");
    const gridUp = this.state("grid", "binary_sensor") !== "off";
    const ok = link !== "off" && [pv, grid, load, batt].every(v => v !== null);
    $("title").textContent = this.cfg.title ?? t.title;
    $("live").textContent = "\u25CF " + (ok ? t.live : t.nodata);
    $("live").className = "live" + (ok ? "" : " bad");
    const flow = (id, p, toHub) => {
      const el = $("f-" + id), a = Math.abs(p ?? 0), on = ok && a > DEAD;
      el.classList.toggle("on", on); el.classList.toggle("rev", !toHub);
      const dur = a > 3000 ? "0.45s" : a > 1000 ? "0.8s" : "1.4s";
      if (el.style.animationDuration !== dur) el.style.animationDuration = dur;
    };
    // Solarman/Deye: grid > 0 = import, < 0 = export; battery < 0 = charging, > 0 = discharging
    flow("pv", pv, true); flow("grid", grid, grid > 0); flow("load", load, false); flow("batt", batt, batt > 0);
    $("v-pv").textContent = W(pv); $("v-grid").textContent = W(grid); $("v-load").textContent = W(load);
    $("v-batt").textContent = soc === null ? "\u2013" : Math.round(soc) + "%";
    $("l-grid").textContent = !gridUp ? t.gridDown : grid > DEAD ? t.importing : grid < -DEAD ? t.exporting : t.grid;
    $("l-batt").textContent = batt === null || Math.abs(batt) <= DEAD ? t.idle : W(batt);
    const tp = this.num("temperature"); $("temp").textContent = tp === null ? "" : Math.round(tp) + " \u00b0C";

    const pills = [];
    if (ok) {
      if (!gridUp) pills.push(["#ff6b6b", t.pillGridDown]);
      else if (grid > DEAD) pills.push(["#7aa7ff", "\u2B07 " + fill(t.pillImport, { w: W(grid) })]);
      else if (grid < -DEAD) pills.push(["#2dd4bf", "\u2B06 " + fill(t.pillExport, { w: W(grid) })]);
      else pills.push(["#8fa3c4", t.pillGridIdle]);
      if (batt < -DEAD) {
        const fromPv = Math.min(-batt, Math.max(0, pv - load)), fromGrid = -batt - fromPv;
        const src = fromPv <= DEAD ? "grid" : fromGrid > DEAD && grid > DEAD ? "both" : "pv";
        pills.push([src === "pv" ? "#ffc53d" : "#7aa7ff", "\uD83D\uDD0B " + fill(t.pillCharge, { src: t.chargeSrc[src] })]);
      } else if (batt > DEAD) pills.push(["#4ade80", "\uD83D\uDD0B " + (grid < -DEAD ? t.pillDischargeExport : t.pillDischarge)]);
      const cap = this.num("battery_capacity"), min = this.floorSoc();
      if (cap && soc !== null && batt < -DEAD && soc < 99) pills.push(["#8fa3c4", fill(t.toFull, { t: this.HM((100 - soc) / 100 * cap / (-batt / 1000)) })]);
      if (cap && soc !== null && batt > DEAD && soc > min) pills.push(["#8fa3c4", fill(t.toSoc, { x: Math.round(min), t: this.HM((soc - min) / 100 * cap / (batt / 1000)) })]);
    }
    const html = pills.map(([c, s]) => `<span class="pill" style="color:${c}">${s}</span>`).join("");
    if (this.lastPills !== html || !$("pills").innerHTML) { $("pills").innerHTML = html; this.lastPills = html; }

    for (let i = 1; i <= this.nBat; i++) {
      const s = this.num(`battery_${i}`), v = this.num(`battery_${i}_voltage`), a = this.num(`battery_${i}_current`);
      const p = v === null || a === null ? null : v * a;
      $("s-" + i).textContent = s === null ? "\u2013" : this.fmt(s, 0) + "%";
      $("fill-" + i).style.width = (s ?? 0) + "%";
      $("fill-" + i).style.background = s > 50 ? "#4ade80" : s > 20 ? "#ffc53d" : "#ff6b6b";
      $("bar-" + i).className = "bar" + (p < -DEAD ? " chg" : p > DEAD ? " dis" : "");
      $("p-" + i).textContent = p === null ? "" : p < -DEAD ? t.charging + " " + W(p) : p > DEAD ? t.discharging + " " + W(p) : t.idle;
      const tmp = this.num(`battery_${i}_temperature`), cyc = this.num(`battery_${i}_cycles`), soh = this.num(`battery_${i}_soh`);
      $("d-" + i).textContent = [v === null ? null : `${this.fmt(v)} V`, tmp === null ? null : `${this.fmt(tmp, 0)} \u00b0C`,
        cyc === null ? null : `${this.fmt(cyc, 0)} ${t.cycles}`, soh === null ? null : `SOH ${this.fmt(soh, 0)}%`].filter(Boolean).join(" \u00b7 ");
    }
    for (const k of DAY) $("day-" + k).textContent = this.fmt(this.num(k)) + (this.num(k) === null ? "" : " kWh");
  }
}
if (!customElements.get("solarman-pv-card")) customElements.define("solarman-pv-card", SolarmanPvCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "solarman-pv-card", name: "Solarman PV Card",
  description: I18N[pickLang(null, navigator.language)].cardDesc, // card picker: browser language
});
