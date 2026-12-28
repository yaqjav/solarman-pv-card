// Sample (fake) Home Assistant states for tests and the screenshot. No real data.
window.makeHass = function (o = {}) {
  const P = o.prefix || "deye_inverter", S = {};
  const add = (dom, k, v) => { S[`${dom}.${P}_${k}`] = { state: String(v) }; };
  const d = Object.assign({ pv_power: 2400, grid_power: -300, load_power: 600, battery_power: -1500, battery: 62, battery_capacity: 10.2,
    temperature: 38, today_production: 14.2, today_load_consumption: 9.8, today_energy_import: 1.4, today_energy_export: 4.1,
    today_battery_charge: 5.3, today_battery_discharge: 3.9 }, o.sensors || {});
  for (const [k, v] of Object.entries(d)) if (v !== null) add("sensor", k, v);
  const nb = o.batteries ?? 2;
  for (let i = 1; i <= nb; i++) {
    add("sensor", `battery_${i}`, 60 + i); add("sensor", `battery_${i}_voltage`, 51.2); add("sensor", `battery_${i}_current`, -14.6);
    add("sensor", `battery_${i}_temperature`, 24); add("sensor", `battery_${i}_cycles`, 112); add("sensor", `battery_${i}_soh`, 98);
  }
  add("binary_sensor", "connection", "on"); add("binary_sensor", "grid", o.gridUp === false ? "off" : "on");
  for (const [k, v] of Object.entries(o.extra || {})) S[k.replace("%P", P)] = { state: String(v) };
  return { states: S, language: o.lang || "en", locale: { language: o.lang || "en" } };
};
