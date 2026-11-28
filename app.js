const preferences = {flow: "1184", base: CARGO_DATA.years.at(-2), target: CARGO_DATA.years.at(-1)};
const field = id => document.getElementById(id);
const million = (n, signed = false) => new Intl.NumberFormat("en", {
  minimumFractionDigits: 3, maximumFractionDigits: 3, signDisplay: signed ? "exceptZero" : "auto",
}).format(n / 1000);
const percent = (n, signed = false) => n === null ? "—" : new Intl.NumberFormat("en", {
  minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: signed ? "exceptZero" : "auto",
}).format(n) + "%";

for (const [id, options] of Object.entries({
  flow: Object.entries(CARGO_DATA.flows),
  base: CARGO_DATA.years.map(year => [year, year]),
  target: CARGO_DATA.years.map(year => [year, year]),
})) {
  const select = field(id);
  for (const [value, label] of options) select.add(new Option(label, value));
  select.value = preferences[id];
  select.addEventListener("change", render);
}

function fillTable(id, rows) {
  field(id).replaceChildren(...rows.map(([label, ...values]) => {
    const tr = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = label;
    tr.append(heading);
    for (const value of values) tr.insertCell().textContent = value;
    return tr;
  }));
}

function renderTrend(series, base, target) {
  const maximum = Math.max(...series.map(row => row.dk + row.foreign));
  const quantum = maximum < 20000 ? 5000 : 20000;
  const peak = Math.max(quantum, Math.ceil(maximum / quantum) * quantum);
  field("scale").replaceChildren(...[peak, peak / 2, 0].map(value => {
    const tick = document.createElement("span");
    tick.textContent = value / 1000;
    return tick;
  }));
  field("trend").replaceChildren(...series.map(row => {
    const column = document.createElement("div");
    column.className = "trend-column";
    column.title = row.year + ": Danish flag " + million(row.dk) + " Mt, foreign flag " + million(row.foreign) + " Mt";
    column.setAttribute("aria-hidden", "true");
    const stack = document.createElement("div");
    stack.className = "stack";
    for (const key of ["foreign", "dk"]) {
      const segment = document.createElement("span");
      segment.className = key;
      segment.style.height = 100 * row[key] / peak + "%";
      stack.append(segment);
    }
    const year = document.createElement("span");
    year.textContent = row.year.slice(-2);
    year.className = row.year === base || row.year === target ? "selected-year" : "year";
    column.append(stack, year);
    return column;
  }));
}

function selection() {
  return ["flow", "base", "target"].map(id => field(id).value);
}

function render() {
  const [flow, base, target] = selection();
  const result = analyzeCargo(CARGO_DATA, flow, base, target);
  field("total").textContent = million(result.total) + " Mt";
  field("total-context").textContent = target + " · " + CARGO_DATA.flows[flow];
  field("change").textContent = million(result.change, true) + " Mt";
  field("change-context").textContent = percent(result.percentage, true) + " vs. " + base;
  field("share").textContent = percent(result.foreignShare);
  field("before-head").textContent = base + " (base)";
  field("after-head").textContent = target + " (comparison)";
  renderTrend(result.series, base, target);
  fillTable("annual", result.series.map(row => [row.year, million(row.dk), million(row.foreign), million(row.dk + row.foreign)]));
  fillTable("breakdown", result.breakdown.map(row => [row.label, million(row.before), million(row.after), million(row.change, true)]));
  field("rounding").textContent = "Rounding residual in the change: " + million(result.rounding, true) +
    " Mt. The summary uses published totals.";
}

field("download").addEventListener("click", () => {
  const [flow, base, target] = selection();
  const csv = comparisonCsv(analyzeCargo(CARGO_DATA, flow, base, target), CARGO_DATA.flows[flow], base, target);
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "skib47-" + flow + "-" + base + "-" + target + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

render();
