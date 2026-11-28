"""Build the browser dataset from the frozen Statbank SKIB47 snapshot."""

from itertools import product
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "data/skib47.json"
URL = "https://api.statbank.dk/v1/data/SKIB47/JSONSTAT?lang=en&FLAG=*&RET=*&GODS=*&Tid=*"
FIRST_YEAR = 2015
FLAGS = {"901": "Danish flag", "990": "Foreign flag"}
FLOWS = {
    "1184": "All movements",
    "1195": "International unloading",
    "1210": "International loading",
    "1200": "Domestic unloading",
    "1215": "Domestic loading",
}


def read_cube(payload):
    cube = payload["dataset"]
    dims = cube["dimension"]
    axis_ids = ["FLAG", "RET", "GODS", "ContentsCode", "Tid"]
    if dims["id"] != axis_ids:
        raise ValueError("Unexpected Statbank dimension order")
    axes = []
    for name in axis_ids:
        index = dims[name]["category"]["index"]
        if sorted(index.values()) != list(range(len(index))):
            raise ValueError(f"Invalid category indices in {name}")
        axes.append([key for key, _ in sorted(index.items(), key=lambda item: item[1])])
    if dims["size"] != list(map(len, axes)) or axes[3] != ["SKIB47"]:
        raise ValueError("Unexpected Statbank dataset shape")
    if dims["ContentsCode"]["category"]["unit"]["SKIB47"]["base"] != "1,000 tonnes":
        raise ValueError("Unexpected Statbank unit")
    rows = dict(zip(product(*axes), cube["value"], strict=True))
    return axes, rows


def build(payload):
    axes, rows = read_cube(payload)
    flags, _, goods, _, source_years = axes
    if flags != list(FLAGS) or "100" not in goods:
        raise ValueError("Unexpected Statbank flag or total codes")
    years = [year for year in source_years if int(year) >= FIRST_YEAR]
    if not years or list(map(int, years)) != list(range(FIRST_YEAR, int(years[-1]) + 1)):
        raise ValueError("Expected contiguous annual data")
    labels = payload["dataset"]["dimension"]["GODS"]["category"]["label"]
    goods = ["100", *(code for code in goods if code != "100")]
    data = {}
    for flow in FLOWS:
        data[flow] = {}
        for flag in flags:
            data[flow][flag] = {
                year: [rows[flag, flow, code, "SKIB47", year] for code in goods]
                for year in years
            }
    for flow in data.values():
        for series in flow.values():
            for values in series.values():
                if any(type(v) is not int or v < 0 for v in values):
                    raise ValueError("Analysis window contains missing or invalid values")

    return {
        "years": years,
        "flags": FLAGS,
        "flows": FLOWS,
        "goods": ["All cargo", *(
            "Boulders, sand and gravel" if code == "955" else labels[code]
            for code in goods[1:]
        )],
        "updated": payload["dataset"]["updated"],
        "data": data,
    }


def render_js(data):
    return "const CARGO_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n"


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="Download a newer SKIB47 snapshot")
    args = parser.parse_args()
    if args.refresh:
        with urlopen(URL, timeout=30) as response:
            snapshot = response.read()
        data = build(json.loads(snapshot))
        SOURCE.write_bytes(snapshot)
    else:
        data = build(json.loads(SOURCE.read_bytes()))
    (ROOT / "data" / "cargo.js").write_text(render_js(data), encoding="utf-8", newline="\n")
