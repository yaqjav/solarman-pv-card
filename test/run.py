"""Browser tests (Playwright + headless Chromium). Usage: python3 test/run.py  (needs: pip install playwright; playwright install chromium)"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
CARD = (root/"dist/solarman-pv-card.js").read_text(); MOCK = (root/"test/mock-hass.js").read_text()
fails = []
def check(name, cond, info=""):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {info}"))
    if not cond: fails.append(name)

JS = """([cfg, ho]) => { const el = document.createElement('solarman-pv-card'); document.body.appendChild(el);
  el.setConfig(cfg); el.hass = makeHass(ho); window.__el = el;
  const r = el.shadowRoot, g = id => r.getElementById(id);
  return { text: r.querySelector('ha-card').innerText, pills: [...r.querySelectorAll('.pill')].map(p => p.textContent),
    nbat: r.querySelectorAll('.bat').length, title: g('title').textContent, live: g('live').textContent,
    flow: Object.fromEntries(['pv','grid','load','batt'].map(k => [k, {on: g('f-'+k).classList.contains('on'), rev: g('f-'+k).classList.contains('rev')}])),
    vals: Object.fromEntries(['pv','grid','load','batt'].map(k => [k, g('v-'+k).textContent])), lgrid: g('l-grid').textContent,
    detail: r.querySelector('.bat small')?.textContent, day: g('day-today_production').textContent, floor: el.floorSoc() }; }"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 480, "height": 900}); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.set_content("<body style='margin:0;background:#0b1220'></body>"); pg.add_script_tag(content=MOCK); pg.add_script_tag(content=CARD)
    def run(cfg, ho=None):
        pg.evaluate("document.body.innerHTML=''"); return pg.evaluate(JS, [cfg, ho or {}])
    # English, defaults
    r = run({}, {"lang": "en"})
    check("element registered", pg.evaluate("!!customElements.get('solarman-pv-card')"))
    check("en default title", r["title"] == "Solar PV", r["title"])
    check("en live", "live" in r["live"], r["live"])
    check("en kW format", r["vals"]["pv"] == "2.40 kW", r["vals"]["pv"])
    check("en day format", r["day"] == "14.2 kWh", r["day"])
    check("en pills", any("Exporting 300 W" in x for x in r["pills"]) and any("Charging the battery from PV" in x for x in r["pills"]), r["pills"])
    check("en to full", any(x.startswith("About ") and "to full" in x for x in r["pills"]), r["pills"])
    check("2 batteries autodetected", r["nbat"] == 2, r["nbat"]); check("battery detail en", "cycles" in r["detail"] and "51.2 V" in r["detail"], r["detail"])
    check("flow dirs charge/export: pv->hub, grid hub->node, load hub->node, batt hub->node",
          r["flow"] == {"pv": {"on": True, "rev": False}, "grid": {"on": True, "rev": True}, "load": {"on": True, "rev": True}, "batt": {"on": True, "rev": True}}, r["flow"])
    # Polish
    r = run({}, {"lang": "pl"})
    check("pl default title", r["title"] == "Fotowoltaika", r["title"]); check("pl live", "na żywo" in r["live"])
    check("pl comma format", r["vals"]["pv"] == "2,40 kW" and r["day"] == "14,2 kWh", (r["vals"], r["day"]))
    check("pl pills", any("Oddajemy do sieci 300 W" in x for x in r["pills"]) and any("Ładujemy baterię z PV" in x for x in r["pills"]), r["pills"])
    check("pl battery text", "cykli" in r["detail"] and "51,2 V" in r["detail"], r["detail"]); check("pl grid label", r["lgrid"] == "oddajemy", r["lgrid"])
    # language override and fallback
    check("language: pl overrides HA en", run({"language": "pl"}, {"lang": "en"})["title"] == "Fotowoltaika")
    check("language: en overrides HA pl", run({"language": "en"}, {"lang": "pl"})["title"] == "Solar PV")
    check("unknown HA language -> en", run({}, {"lang": "de"})["title"] == "Solar PV")
    check("hass.locale only (pl-PL) -> pl", pg.evaluate("""() => { const e=document.createElement('solarman-pv-card'); document.body.appendChild(e); e.setConfig({}); const h=makeHass(); h.language=undefined; h.locale={language:'pl'}; e.hass=h; return e.shadowRoot.getElementById('title').textContent }""") == "Fotowoltaika")
    # custom title / prefix, html in title is text
    r = run({"title": "My <b>house</b>", "prefix": "my_deye"}, {"prefix": "my_deye"})
    check("custom title as plain text", r["title"] == "My <b>house</b>" and "live" in r["live"], r)
    check("wrong prefix -> no data", "no data" in run({"prefix": "nope"})["live"])
    # battery count
    check("1 battery", run({}, {"batteries": 1})["nbat"] == 1); check("0 batteries (no section)", run({}, {"batteries": 0})["nbat"] == 0)
    check("3 batteries", run({}, {"batteries": 3})["nbat"] == 3); check("config batteries:1 overrides", run({"batteries": 1})["nbat"] == 1)
    check("rebuild when count changes", pg.evaluate("""() => { const e=window.__el; e.setConfig({}); e.hass=makeHass({batteries:4}); return e.shadowRoot.querySelectorAll('.bat').length }""") == 4)
    # flow directions: import + discharge
    r = run({}, {"sensors": {"grid_power": 800, "battery_power": 900, "pv_power": 0, "load_power": 1700}})
    check("import: grid node->hub; discharge hub<-batt (batt toHub)", r["flow"]["grid"] == {"on": True, "rev": False} and r["flow"]["batt"] == {"on": True, "rev": False} and not r["flow"]["pv"]["on"], r["flow"])
    check("import pill + label", any("Drawing 800 W" in x for x in r["pills"]) and r["lgrid"] == "importing", (r["pills"], r["lgrid"]))
    r = run({}, {"sensors": {"grid_power": 800, "battery_power": -1200, "pv_power": 0, "load_power": 300}})
    check("charging from grid", any("from the grid" in x for x in r["pills"]), r["pills"])
    r = run({}, {"gridUp": False}); check("grid down", r["lgrid"] == "grid down" and any("Grid down" in x for x in r["pills"]), r)
    r = run({}, {"sensors": {"grid_power": 10, "battery_power": 5}}); check("dead band: no flow on grid/batt", not r["flow"]["grid"]["on"] and not r["flow"]["batt"]["on"], r["flow"])
    # "To X%" target: programs / battery_low_soc / default
    DIS = {"sensors": {"battery_power": 1000, "pv_power": 0, "grid_power": 0, "load_power": 1000}}
    def prog(times_socs, **kw):
        ex = {}
        for i, (tm, sc) in enumerate(times_socs, 1): ex[f"time.%P_program_{i}_time"] = tm; ex[f"number.%P_program_{i}_soc"] = sc
        return {**DIS, "extra": ex, **kw}
    now = pg.evaluate("new Date().toTimeString().slice(0,8)"); print("browser time", now)
    r = run({}, prog([("00:00:00", 45), ("23:59:59", 80)])); check("current program soc (00:00 -> 45)", r["floor"] == 45 and any(x.startswith("About ") and "to 45%" in x for x in r["pills"]), (r["floor"], r["pills"]))
    r = run({}, prog([("23:59:58", 70), ("23:59:59", 80)])); check("before first program -> last program (80)", r["floor"] == 80, r["floor"])
    r = run({}, prog([("00:00:00", 50)])); check("single program", r["floor"] == 50)
    r = run({}, {**DIS, "extra": {"number.%P_battery_low_soc": 25}}); check("no programs -> battery_low_soc number (25)", r["floor"] == 25, r["floor"])
    r = run({}, {**DIS, "sensors": {**DIS["sensors"], "battery_low_soc": 22}}); check("no programs -> battery_low_soc sensor (22)", r["floor"] == 22, r["floor"])
    r = run({}, DIS); check("nothing -> default 30", r["floor"] == 30 and any("to 30%" in x for x in r["pills"]), (r["floor"], r["pills"]))
    r = run({"default_soc": 15}, DIS); check("default_soc config", r["floor"] == 15, r["floor"])
    r = run({}, {**DIS, "extra": {"time.%P_program_1_time": "00:00:00", "number.%P_program_1_soc": "unavailable", "number.%P_battery_low_soc": 27}}); check("unavailable program soc ignored -> low_soc", r["floor"] == 27, r["floor"])
    r = run({}, {**DIS, "sensors": {**DIS["sensors"], "battery": 20}, "extra": {"number.%P_battery_low_soc": 25}}); check("soc below floor: no 'To' pill", not any("to 25%" in x for x in r["pills"]), r["pills"])
    r = run({"language": "pl"}, prog([("00:00:00", 45)])); check("pl 'Do 45% ok.'", any(x.startswith("Do 45% ok.") for x in r["pills"]), r["pills"])
    r = run({}, {**DIS, "sensors": {**DIS["sensors"], "battery_capacity": 1000}}); check("over a day text", any("over a day" in x for x in r["pills"]), r["pills"])
    # click -> more-info
    ev = pg.evaluate("""() => new Promise(res => { const e=document.createElement('solarman-pv-card'); document.body.appendChild(e); e.setConfig({prefix:'deye_inverter'}); e.hass=makeHass();
      e.addEventListener('hass-more-info', ev => res(ev.detail.entityId)); e.shadowRoot.querySelector('[data-e=pv_power]').dispatchEvent(new Event('click')); })""")
    check("click opens more-info", ev == "sensor.deye_inverter_pv_power", ev)
    check("no JS errors", not errs, errs)
    # screenshots (sample data only)
    for lang in ("en", "pl"):
        pg.evaluate("document.body.innerHTML=''"); pg.evaluate("""([l]) => { const e=document.createElement('solarman-pv-card'); e.style.cssText='display:block;width:440px;margin:16px'; document.body.appendChild(e); e.setConfig({language:l}); e.hass=makeHass({lang:l}); }""", [lang])
        pg.wait_for_timeout(1200); pg.locator("solarman-pv-card").screenshot(path=str(root/f"test/out/screenshot-{lang}.png"))
    b.close()
print("\nFAILED: " + ", ".join(fails) if fails else "\nALL PASSED"); sys.exit(1 if fails else 0)
