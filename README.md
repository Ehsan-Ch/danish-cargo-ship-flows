# Danish Cargo Ship Flows

Explore cargo handled by cargo ships in major Danish ports by vessel flag, traffic direction and commodity. Compare any two years from 2015 to 2025, see what drove the change and export the comparison as CSV.

[Open the interactive dashboard](https://ehsan-ch.github.io/danish-cargo-ship-flows/)

## What changed in 2025

- Cargo handled rose **2.9%** from 62.711 million tonnes in 2024 to **64.508 million tonnes** in 2025. Foreign-flagged vessels accounted for **85.8%** of the 2025 volume.
- Goods in containers made the largest positive contribution, rising **1.983 million tonnes** to **9.273 million tonnes**. Boulders, sand and gravel fell **0.532 million tonnes**, the largest negative contribution.
- International loading rose from **13.893** to **16.627 million tonnes**. International unloading and both domestic directions fell.

## Method and scope

Statistics Denmark publishes weights in thousands of tonnes. Under each direction and commodity, the dashboard adds the two published vessel flag categories. Foreign-flag share divides foreign-flag throughput by the two-flag total. Flag means vessel registration. It does not identify cargo origin or destination.

The four direction filters are international unloading, international loading, domestic unloading and domestic loading. The all-movements view uses the published combined direction. The cargo breakdown subtracts the base year from the comparison year for each of 20 commodities. The small rounding residual is the published total change minus the sum of those differences. All calculations use source integers. Display converts to million tonnes.

The archived source covers 1997–2025. The dashboard uses the recent continuous window 2015–2025, which has all observations required for the comparison and breakdown. The data describe reported throughput in major Danish ports. Cargo moved between domestic ports can appear at both ends, and container cargo is reported by weight. There are no vessel tracks or shipment-level records.

## Reproduce

Open `index.html` from the checkout or use the hosted dashboard. With Python 3.12 and Node 22 installed, run the following commands. There are no package dependencies.

```sh
python build.py
python -m unittest -v
node --test test-analysis.cjs
```

`python build.py --refresh` requests a newer source snapshot and regenerates the dashboard data. Published historical figures can be revised by Statistics Denmark.

## Source

[Statistics Denmark, Statbank SKIB47](https://m.statbank.dk/TableInfo/SKIB47?lang=1), retrieved 28 November 2026. The archived response `data/skib47.json` carries the provider revision timestamp of 12 May 2026 at 06:00 UTC. Data are used under Statistics Denmark’s [CC BY 4.0 terms](https://www.dst.dk/en/Statistik/hjaelp-til-statistikbanken/api). See [LICENSE](LICENSE) for the code license.
