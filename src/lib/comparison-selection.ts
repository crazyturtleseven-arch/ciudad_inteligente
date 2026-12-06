import { resolvePopulationYear } from "../config/map";

type ParamReader = Pick<URLSearchParams, "getAll">;

function readSingleParam(params: ParamReader, key: string) {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] : undefined;
}

export function resolveComparisonSelection(params: ParamReader, codes: string[]) {
  const firstCode = codes.find((code) => code === readSingleParam(params, "zona1")) ?? codes[0] ?? "";
  const eligible = codes.filter((code) => code !== firstCode);
  const secondCode = eligible.find((code) => code === readSingleParam(params, "zona2")) ?? eligible[0] ?? "";
  const thirdCode = codes.find((code) =>
    code === readSingleParam(params, "zona3") && code !== firstCode && code !== secondCode,
  ) ?? "";

  return {
    firstCode,
    secondCode,
    thirdCode,
    year: resolvePopulationYear(readSingleParam(params, "anio")),
    showRates: readSingleParam(params, "tasas") === "1",
  };
}
