import { expect, it } from "vitest";
import { resolvePopulationYear } from "../../src/config/map";
import { resolveComparisonSelection } from "../../src/lib/comparison-selection";

const codes = ["01", "02", "50"];

it("restores a valid comparison, year, and rate flag from a deep link", () => {
  expect(resolveComparisonSelection(new URLSearchParams("zona1=50&zona2=02&anio=2018&tasas=1"), codes))
    .toEqual({ firstCode: "50", secondCode: "02", thirdCode: "", year: 2018, showRates: true });
});

it("restores a distinct third zone and ignores a repeated zone", () => {
  expect(resolveComparisonSelection(new URLSearchParams("zona1=50&zona2=02&zona3=01"), codes))
    .toEqual({ firstCode: "50", secondCode: "02", thirdCode: "01", year: resolvePopulationYear(undefined), showRates: false });
  expect(resolveComparisonSelection(new URLSearchParams("zona1=50&zona2=02&zona3=02"), codes).thirdCode).toBe("");
});

it("uses the existing defaults for unknown, repeated, or conflicting parameters", () => {
  const currentYear = resolvePopulationYear(undefined);
  expect(resolveComparisonSelection(new URLSearchParams(
    "zona1=unknown&zona2=01&zona2=50&anio=2018&anio=2030&tasas=1&tasas=0",
  ), codes)).toEqual({ firstCode: "01", secondCode: "02", thirdCode: "", year: currentYear, showRates: false });
});

it("falls back to the next eligible zone and current supported year for invalid values", () => {
  expect(resolveComparisonSelection(new URLSearchParams("zona1=02&zona2=02&anio=invalid&tasas=true"), codes))
    .toEqual({ firstCode: "02", secondCode: "01", thirdCode: "", year: resolvePopulationYear(undefined), showRates: false });
});
