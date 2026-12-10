# VoltPlan Wiring Diagrams · MCP Server

> **I refit my boat with Claude as the electrician. Here's the MCP that made it possible.**

An [MCP](https://modelcontextprotocol.io/) server that gives Claude (or any MCP-compatible AI) domain expertise in 12V / 24V / 48V electrical systems — sizing the bank, picking the wire gauge, recommending the fuse, and generating a complete wiring diagram. For boats, campers, vans, and off-grid builds.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/wiring-diagram-mcp.svg)](https://www.npmjs.com/package/wiring-diagram-mcp)
[![MCP](https://img.shields.io/badge/MCP-compatible-7c3aed.svg)](https://modelcontextprotocol.io/)
[![Hosted](https://img.shields.io/badge/hosted-mcp.voltplan.app-22c55e.svg)](https://mcp.voltplan.app/mcp)

```json
{ "mcpServers": { "wiring-diagram": { "url": "https://mcp.voltplan.app/mcp" } } }
```

Drop that into your `claude_desktop_config.json`, restart Claude, ask: *"Plan a 400 Ah lithium house bank for a 30 ft sailboat with 2 days of autonomy."* Done.

---

## Why this exists

Built while refitting *Largo*, a 1996 Maxum, in Roermond. The math kept getting in the way of the work — sizing the bank, then the gauge, then the fuse, then redoing all of it after one load changed. So I gave Claude the math. Now it sizes the bank, picks the gauge, and generates the diagram. I'd rather just do the cabling.

The calculations are the same ones any cruiser or vanlifer ends up doing on graph paper at 11pm. This server makes them a one-sentence prompt.

## What it does

Eleven tools, all callable by name from any MCP client:

| Tool | What it does |
|---|---|
| `calculate_power_budget` | Daily energy draw from a list of loads (Wh, Ah, peak power) |
| `calculate_battery_bank` | Bank size for given consumption + autonomy + DoD |
| `calculate_battery_config` | Series/parallel arrangement to hit a target voltage and capacity |
| `calculate_solar_size` | Panel wattage to recharge daily, accounting for sun hours and losses |
| `calculate_wire_gauge` | AWG / mm² for current and run length, with fuse recommendation |
| `calculate_inverter_size` | Inverter wattage for AC loads, with surge headroom and DC current draw |
| `calculate_charging_time` | Time from X% to Y% SoC, with bulk and absorption phases |
| `generate_wiring_diagram` | Complete schematic as an image (PNG, default) or icon-free SVG, auto-fused and protected, plus a link that opens the system in the VoltPlan editor |
| `list_component_types` | Component reference and example configs for diagram building |
| `find_components` | Real products from VoltPlan's curated catalogue that match a spec (category, system voltage, watts, Ah/Wh, pure sine), closest rating first, with product page and buy links |
| `build_bom` | Shopping list for the same system the diagram takes: components with matching catalogue products, cable per gauge with lengths, fuses, fuse holders, terminals and tools, sized like the diagram |

## Demo

Three real prompts, three real outputs.

### 1. Size a sailboat house bank

> *"Plan a 400 Ah lithium house bank for a 30 ft sailboat. Loads: 12V fridge 24/7 (60W), LED nav and cabin lights (25W, 4h/day), USB chargers (30W, 2h/day), occasional inverter for a laptop (90W, 3h/day). 2 days of autonomy without solar, LiFePO4 with 80% DoD."*

Claude calls `calculate_power_budget` then `calculate_battery_bank`:

```
Total daily energy: 1,870 Wh/day  (155.8 Ah/day at 12V)
Peak load:           205 W        (17.1 A)

Required capacity (2 days × 80% DoD):  4,675 Wh / 389.6 Ah
Recommended bank: 4 × 100 Ah / 12.8 V LiFePO4 in parallel (4P)
Total / usable:   400 Ah / 5,120 Wh   →   4,096 Wh usable
                  ≈ 2.2 days of autonomy
```

### 2. Pick a gauge for an inverter run

> *"What gauge wire for a 50A inverter run, 3 meters one-way, 12V, marine environment, max 3% drop?"*

Claude calls `calculate_wire_gauge`:

```
Recommended cable:    16 mm² (6 AWG)   — rated 65 A
Voltage drop:         0.34 V (2.80%)   ✓ within target
Total resistance:     6.7 mΩ
Power lost as heat:   16.8 W
Fuse:                 70 A ANL bolt-down, within 18 cm of battery+

Status: OK — wire size meets all requirements.
```

(Ampacity alone would allow 10 mm² / 8 AWG, but voltage drop drives the choice up at this length.)

### 3. Generate a full schematic

> *"Generate a wiring diagram for: 2 × 100W solar → MPPT → 200 Ah LiFePO4 → BMV-712 monitor → main 12V bus → fridge, lights, USB."*

Claude calls `generate_wiring_diagram` and shows the schematic as an image: batteries with terminals, MPPT charger, auto-generated shunt, main switch, low-voltage cutoff, and fused load lines in red/black with computed gauges. Below it comes a link that opens the system in the VoltPlan editor with the battery, the solar panel and the first load already placed, to finish, save and turn into a shopping list.

Loads need only `power` or `current`, batteries only `capacityAh` or `energyWh`; the server derives the rest, and voltages default to the first battery's.

See [`examples/`](./examples) for five fully-worked scenarios — sailboat refit, Sprinter van, off-grid cabin, day sailer, live-aboard — each with the prompt, the expected tool calls, and the resulting numbers.

## 5-minute setup

### Claude Desktop (hosted — easiest)

Edit `claude_desktop_config.json` (Settings → Developer → Edit Config):

```json
{
  "mcpServers": {
    "wiring-diagram": {
      "url": "https://mcp.voltplan.app/mcp"
    }
  }
}
```

Restart Claude. The hammer icon in the chat input means tools are active.

### Claude Desktop (local via npx)

```json
{
  "mcpServers": {
    "wiring-diagram": {
      "command": "npx",
      "args": ["wiring-diagram-mcp"]
    }
  }
}
```

### Claude Code

```bash
# hosted
claude mcp add wiring-diagram --transport http https://mcp.voltplan.app/mcp

# local
claude mcp add wiring-diagram -- npx wiring-diagram-mcp
```

### Cursor

Edit `~/.cursor/mcp.json` (or `.cursor/mcp.json` per-project):

```json
{
  "mcpServers": {
    "wiring-diagram": {
      "url": "https://mcp.voltplan.app/mcp"
    }
  }
}
```

### Cline (VS Code)

Open the Cline panel → MCP Servers → Edit MCP Settings, then:

```json
{
  "mcpServers": {
    "wiring-diagram": {
      "url": "https://mcp.voltplan.app/mcp"
    }
  }
}
```

### Self-hosted HTTP server

```bash
npm install
npm run build
npm run start:http   # listens on http://localhost:3001/mcp
```

| Env var | Default | Purpose |
|---|---|---|
| `VOLTPLAN_API_URL` | `https://voltplan.app` | VoltPlan instance for diagram rendering, catalogue matches (`find_components`) and shopping lists (`build_bom`) |
| `VOLTPLAN_PB_URL` | `https://base.voltplan.app` | VoltPlan catalogue (public, read-only) for curated cable and fuse links |
| `VOLTPLAN_TELEMETRY` | on | `off` disables the usage events described under [Telemetry](#telemetry) |
| `PORT` | `3001` | HTTP server port |

### Docker

```bash
docker build -t wiring-diagram-mcp .
docker run -p 3001:3001 wiring-diagram-mcp
```

## Architecture

![Architecture](./docs/architecture.svg)

Calculations run inside the MCP server and are deterministic. Diagram rendering hits the VoltPlan API and returns a PNG (or SVG) that the AI client shows in the chat, or an interactive viewer in hosts with MCP Apps (see below). `find_components` and `build_bom` call VoltPlan's public `/api/components/match` and `/api/diagram/bom` endpoints; the shopping list is sized by the same code that renders the diagram. `calculate_wire_gauge` additionally reads VoltPlan's public catalogue (cached for an hour) to link the recommended cable and fuse to a curated product; without it the links fall back to a store search.

### Links and attribution

Buy links go through `voltplan.app/api/go` with `source=mcp`, which picks the reader's local Amazon store; VoltPlan earns a commission on purchases (Amazon Associate). Links to voltplan.app pages carry `utm_source=mcp`.

`https://mcp.voltplan.app/mcp-clean` serves the same tools without buy links and without pointers to other VoltPlan pages (tool descriptions included). Use it where tool output must not carry promotional content, e.g. Anthropic's connector directory. The diagram's editor link stays, because it opens the generated system for editing. `find_components` and `build_bom` return no links at all there: product names, specs, quantities and ratings only. The same holds for the interactive viewer: there it shows a parts list without buy buttons.

### Interactive diagram in the chat (MCP Apps)

`generate_wiring_diagram` declares an [MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) view (`_meta.ui.resourceUri` → `ui://wiring-diagram/diagram-viewer-v1.html`, spec 2026-01-26). Hosts that support MCP Apps (Claude, ChatGPT, VS Code Copilot, Goose, …) show the diagram as a viewer in the chat instead of a static image:

- zoom (buttons, Ctrl/⌘ + scroll, pinch, double-click), pan by dragging, fit, full screen where the host offers it;
- **Open in VoltPlan editor** (through the host's `ui/open-link`);
- **Shopping list** (**Parts list** on `/mcp-clean`): calls `build_bom` with the same system and shows it as a table below the diagram, with buy buttons on `/mcp`.

The view gets a light SVG (icons loaded from VoltPlan, the only domain in its CSP `resourceDomains`) and the shopping list through the tool results' `_meta`, which the model never sees; the model and hosts without MCP Apps keep getting the PNG and the text. Against a VoltPlan without the `?format=json` render mode the viewer shows that PNG instead of the SVG.

The view lives in `viewer/` and is bundled into `dist/viewer.html` by `npm run build:viewer` (part of `npm run build`, `npm run dev` and `npm test`). Try it locally with the `basic-host` example of [ext-apps](https://github.com/modelcontextprotocol/ext-apps/tree/main/examples/basic-host): `SERVERS='["http://localhost:3001/mcp"]' npx tsx serve.ts`.

## Telemetry

The server sends anonymous usage events to VoltPlan's cookieless analytics (Umami), into a website of their own ("VoltPlan MCP"), apart from the voltplan.app web analytics: connection handshakes and tool calls, with the tool name, a few coarse inputs (system voltage, output format, product category) and the client's product name (e.g. `claude-ai`, from the MCP `clientInfo` or the HTTP User-Agent). No prompts, no tool arguments beyond those, no IP-derived identifiers. Events record the endpoint as their page (`/mcp` or `/mcp-clean`). Set `VOLTPLAN_TELEMETRY=off` to disable it.

## Examples

Worked scenarios in [`examples/`](./examples):

- [Sailboat refit (30 ft, cruising)](./examples/sailboat-refit.md)
- [Sprinter van conversion](./examples/sprinter-van.md)
- [Off-grid cabin](./examples/off-grid-cabin.md)
- [Day sailer (minimal)](./examples/day-sailer.md)
- [Live-aboard (heavy loads, AC galley)](./examples/live-aboard.md)

## Roadmap

- AC-side calculations: shore power inlet, breaker panel sizing, isolation transformer
- More battery chemistries: AGM/Gel sizing curves, lead-carbon
- Multi-bank topologies: starter + house with combiner / DC-DC charger
- Wire run optimization: shared trunks, terminal block placement

## Related

- [VoltPlan](https://voltplan.app) — web app for visual electrical system design
- [VoltPlan Wire Gauge Calculator](https://voltplan.app) — free, no signup

## About

Built by Stefan Lange-Hegermann ([yuzuhub.com](https://yuzuhub.com)). Powered by [VoltPlan](https://voltplan.app).

Issues, ideas, and pull requests welcome on [GitHub](https://github.com/YUZU-Hub/wiring-diagram-mcp).

## License

MIT — see [LICENSE](LICENSE).
