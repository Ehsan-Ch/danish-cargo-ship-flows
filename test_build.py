import json
import unittest

from build import ROOT, SOURCE, build, read_cube, render_js


class CargoSnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.payload = json.loads(SOURCE.read_bytes())
        cls.axes, cls.raw = read_cube(cls.payload)
        cls.data = build(cls.payload)

    def test_frozen_snapshot_reproduces_browser_data(self):
        self.assertEqual((ROOT / "data/cargo.js").read_bytes(), render_js(self.data).encode())
        self.assertEqual(self.data["years"][0], "2015")
        self.assertGreaterEqual(int(self.data["years"][-1]), 2025)
        self.assertEqual(self.data["data"]["1184"]["901"]["2025"][0], 9162)
        self.assertEqual(self.data["data"]["1184"]["990"]["2025"][0], 55346)

    def test_directions_reconcile_with_source_totals(self):
        partitions = {"1184": ["1195", "1200", "1210", "1215"],
                      "1190": ["1195", "1200"], "1205": ["1210", "1215"]}
        for flag in self.axes[0]:
            for year in self.data["years"]:
                for goods in self.axes[2]:
                    for total, parts in partitions.items():
                        source = self.raw[flag, total, goods, "SKIB47", year]
                        parts_sum = sum(self.raw[flag, part, goods, "SKIB47", year] for part in parts)
                        self.assertLessEqual(abs(source - parts_sum), 2)

    def test_commodity_subtotals_reconcile_with_published_totals(self):
        for flow in self.data["data"].values():
            for flag in flow.values():
                for values in flag.values():
                    self.assertLessEqual(abs(values[0] - sum(values[1:])), 11)
