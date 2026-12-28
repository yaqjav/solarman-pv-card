# Solarman PV Card

A Lovelace card for [Home Assistant](https://www.home-assistant.io/) that shows live energy flow for **Deye** hybrid inverters connected through the [Solarman](https://github.com/StephanJoubert/home_assistant_solarman) integration: panels, grid, home, battery, per-battery details and today's totals. Animated dots show the real direction of every flow.

![Screenshot](docs/screenshot.png)

*Polska wersja opisu: [zobacz niżej](#polski).*

## Features

- Animated flows PV / grid / home / battery, direction follows the sign of the power sensors (import vs export, charge vs discharge).
- Status pills: what the grid and battery are doing, charge source (PV / grid / both), estimated **time to full** and **time to the discharge floor**.
- The "To X%" estimate uses the SOC of the **currently active inverter program** (`program_1..6_time` / `program_1..6_soc`). If those entities do not exist it falls back to `battery_low_soc`, then to `default_soc` (30 %).
- Any number of batteries (auto-detected, or set `batteries`).
- English and Polish, picked from the Home Assistant language, override with `language`. Numbers are formatted for the language.
- Tap any element to open its entity's more-info dialog.

## Installation

### HACS (custom repository)

1. HACS → three-dot menu → **Custom repositories**.
2. Add `https://github.com/yaqjav/solarman-pv-card`, category **Dashboard** (Lovelace).
3. Install **Solarman PV Card**, then reload the browser.

### Manual

1. Copy `dist/solarman-pv-card.js` to `<config>/www/solarman-pv-card.js`.
2. Settings → Dashboards → ⋮ → **Resources** → add `/local/solarman-pv-card.js`, type **JavaScript module**.
3. Reload the browser (hard refresh).

## Configuration

```yaml
type: custom:solarman-pv-card
prefix: deye_inverter
```

| Option | Default | Description |
|---|---|---|
| `prefix` | `deye_inverter` | Common part of your entity ids. The card reads `sensor.<prefix>_pv_power`, `binary_sensor.<prefix>_connection` etc. Check **Developer tools → States** and copy everything between the domain and the last part, e.g. `sensor.deye_inverter_pv_power` → `deye_inverter`. |
| `title` | `Solar PV` / `Fotowoltaika` | Card title. |
| `language` | HA language | `en` or `pl`. Other languages fall back to `en`. |
| `batteries` | auto | Number of battery packs (0-8). Auto-detect counts `sensor.<prefix>_battery_1`, `_2`, ... |
| `default_soc` | `30` | Discharge floor (%) used when no program / `battery_low_soc` entity is available. |

See [`examples/dashboard.yaml`](examples/dashboard.yaml).

## Required entities

All names are `<domain>.<prefix>_<name>`. Names come from the Solarman integration; if yours differ, rename the entities in HA.

| Entity | Needed | Notes |
|---|---|---|
| `sensor.…_pv_power`, `_grid_power`, `_load_power`, `_battery_power` | yes | Watts. Grid: **+ import, - export**. Battery: **- charging, + discharging**. |
| `sensor.…_battery` | yes | Total SOC (%). |
| `sensor.…_battery_capacity` | optional | kWh, needed for time estimates. |
| `sensor.…_temperature` | optional | Inverter temperature. |
| `binary_sensor.…_connection`, `binary_sensor.…_grid` | optional | Connection and grid status. |
| `sensor.…_battery_N`, `_battery_N_voltage`, `_current`, `_temperature`, `_cycles`, `_soh` | optional | Per pack, N = 1, 2, ... Missing values are hidden. |
| `sensor.…_today_production`, `_today_load_consumption`, `_today_energy_import`, `_today_energy_export`, `_today_battery_charge`, `_today_battery_discharge` | optional | kWh. |
| `time.…_program_N_time`, `number.…_program_N_soc` (N = 1..6) | optional | Inverter charge programs, used for the "To X%" estimate. |
| `number.…_battery_low_soc` (or `sensor.`) | optional | Fallback discharge floor. |

If the sign convention of your sensors is opposite, the dots will run the wrong way; invert the sensor with a template helper.

## Development

```bash
pip install playwright && playwright install chromium
python3 test/run.py     # runs the browser tests and saves sample screenshots to test/out/
```

## License

MIT, see [LICENSE](LICENSE).

---

<a id="polski"></a>
# Polski

Karta Lovelace dla [Home Assistanta](https://www.home-assistant.io/) pokazująca na żywo przepływ energii z falowników hybrydowych **Deye** podłączonych przez integrację [Solarman](https://github.com/StephanJoubert/home_assistant_solarman): panele, sieć, dom, bateria, szczegóły każdej baterii i dzienne sumy. Animowane kropki pokazują rzeczywisty kierunek przepływu.

![Zrzut ekranu](docs/screenshot.png)

## Funkcje

- Animowane przepływy PV / sieć / dom / bateria; kierunek wynika ze znaku czujników mocy (pobór i oddawanie, ładowanie i rozładowanie).
- Plakietki ze stanem: sieć, bateria, źródło ładowania (PV / sieć / oba), szacowany **czas do pełna** i **czas do progu rozładowania**.
- Czas „Do X%" liczony jest do progu SOC **aktualnego programu falownika** (`program_1..6_time` / `program_1..6_soc`). Gdy tych encji brak, karta używa `battery_low_soc`, a potem `default_soc` (30 %).
- Dowolna liczba baterii (wykrywana automatycznie lub opcja `batteries`).
- Polski i angielski wg języka Home Assistanta, wymuszenie opcją `language`. Liczby formatowane zgodnie z językiem.
- Kliknięcie elementu otwiera okno szczegółów encji.

## Instalacja

### HACS (własne repozytorium)

1. HACS → menu z trzema kropkami → **Własne repozytoria**.
2. Dodaj `https://github.com/yaqjav/solarman-pv-card`, kategoria **Dashboard** (Lovelace).
3. Zainstaluj **Solarman PV Card** i odśwież przeglądarkę.

### Ręcznie

1. Skopiuj `dist/solarman-pv-card.js` do `<config>/www/solarman-pv-card.js`.
2. Ustawienia → Pulpity → ⋮ → **Zasoby** → dodaj `/local/solarman-pv-card.js`, typ **moduł JavaScript**.
3. Odśwież przeglądarkę (Ctrl+F5).

## Konfiguracja

```yaml
type: custom:solarman-pv-card
prefix: deye_inverter
title: Moja instalacja
language: pl
```

| Opcja | Domyślnie | Opis |
|---|---|---|
| `prefix` | `deye_inverter` | Wspólna część nazw encji. Karta czyta `sensor.<prefix>_pv_power`, `binary_sensor.<prefix>_connection` itd. W **Narzędziach deweloperskich → Stany** skopiuj część między domeną a ostatnim członem, np. `sensor.deye_inverter_pv_power` → `deye_inverter`. |
| `title` | `Fotowoltaika` / `Solar PV` | Tytuł karty. |
| `language` | język HA | `pl` lub `en`; inne języki → `en`. |
| `batteries` | auto | Liczba baterii (0-8). Auto: zliczane `sensor.<prefix>_battery_1`, `_2`, ... |
| `default_soc` | `30` | Próg rozładowania (%), gdy brak programów i `battery_low_soc`. |

## Wymagane encje

Nazwy mają postać `<domena>.<prefix>_<nazwa>` (lista jak w tabeli angielskiej wyżej).

- **Wymagane:** `sensor.…_pv_power`, `_grid_power`, `_load_power`, `_battery_power` (W; sieć: **+ pobór, - oddawanie**; bateria: **- ładowanie, + rozładowanie**) oraz `sensor.…_battery` (SOC %).
- **Opcjonalne:** `_battery_capacity` (kWh, potrzebne do czasów), `_temperature`, `binary_sensor.…_connection`, `binary_sensor.…_grid`, parametry baterii `_battery_N`, `_battery_N_voltage`, `_current`, `_temperature`, `_cycles`, `_soh`, sumy dzienne `_today_*`, programy falownika `time.…_program_N_time` i `number.…_program_N_soc` (N = 1..6), `number.…_battery_low_soc`.

Jeśli Twoje czujniki mają odwrotny znak, kropki popłyną w złą stronę. Odwróć znak czujnika szablonem (template helper).

## Licencja

MIT, patrz [LICENSE](LICENSE).
