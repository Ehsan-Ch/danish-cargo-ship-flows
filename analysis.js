/* The dataset uses integer thousands of tonnes. */
function analyzeCargo(data, flow, base, target) {
  const years = data.years;
  const series = data.data[flow];
  const [dk, foreign] = Object.keys(data.flags);
  const value = (year, goods) => series[dk][year][goods] + series[foreign][year][goods];
  const breakdown = data.goods.slice(1).map((label, index) => {
    const before = value(base, index + 1);
    const after = value(target, index + 1);
    return {label, before, after, change: after - before};
  }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const total = value(target, 0);
  const before = value(base, 0);
  const change = total - before;
  return {
    series: years.map(year => ({year, dk: series[dk][year][0], foreign: series[foreign][year][0]})),
    total, before, change, percentage: before ? 100 * change / before : null,
    foreignShare: total ? 100 * series[foreign][target][0] / total : null,
    breakdown, rounding: change - breakdown.reduce((sum, row) => sum + row.change, 0),
  };
}

function comparisonCsv(result, flow, base, target) {
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  const rows = [
    ["flow", "base_year", "comparison_year", "item", "base_thousand_tonnes", "comparison_thousand_tonnes", "change_thousand_tonnes"],
    [flow, base, target, "All cargo (published totals)", result.before, result.total, result.change],
    ...result.breakdown.map(row => [flow, base, target, row.label, row.before, row.after, row.change]),
    [flow, base, target, "Rounding residual in change", "", "", result.rounding],
  ];
  return rows.map(row => row.map(quote).join(",")).join("\r\n") + "\r\n";
}

if (typeof module !== "undefined") module.exports = {analyzeCargo, comparisonCsv};
