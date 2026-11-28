const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {test} = require("node:test");
const {analyzeCargo, comparisonCsv} = require("./analysis.js");
const data = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "data/cargo.js"), "utf8") + "\nCARGO_DATA");

test("matches independently checked 2024 and 2025 source totals", () => {
  const all = analyzeCargo(data, "1184", "2024", "2025");
  assert.equal(all.total, 64508);
  assert.equal(all.before, 62711);
  assert.equal(all.change, 1797);
  assert.equal(all.foreignShare, 55346 / 64508 * 100);
  assert.deepEqual(all.breakdown[0], {label: "Goods in containers", before: 7290, after: 9273, change: 1983});
  assert.equal(analyzeCargo(data, "1210", "2024", "2025").change, 2734);
});

test("reconciles every comparison including same-year and reverse selections", () => {
  for (const flow of Object.keys(data.flows)) {
    for (const base of data.years) {
      for (const year of data.years) {
        const result = analyzeCargo(data, flow, base, year);
        const reverse = analyzeCargo(data, flow, year, base);
        const displayed = result.series.find(point => point.year === year);
        assert.equal(result.total, displayed.dk + displayed.foreign);
        assert.equal(result.change + reverse.change, 0);
        assert.equal(result.change, result.breakdown.reduce((n, row) => n + row.change, result.rounding));
        assert.equal(result.breakdown.length, 20);
        assert.ok(result.breakdown.every((row, i, rows) => i === 0 || Math.abs(rows[i - 1].change) >= Math.abs(row.change)));
      }
    }
  }
});

test("exports units, selected direction and quoted commodity labels", () => {
  const result = analyzeCargo(data, "1184", "2024", "2025");
  const csv = comparisonCsv(result, data.flows["1184"], "2024", "2025");
  assert.match(csv, /"change_thousand_tonnes"/);
  assert.match(csv, /"All movements","2024","2025","Goods in containers","7290","9273","1983"/);
  assert.match(csv, /"Boulders, sand and gravel"/);
  assert.equal(csv.trimEnd().split("\r\n").length, 23);
});
