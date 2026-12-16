"use client";

import { useState } from "react";
import { formatColombianNumber } from "@/config/project";

const categories = [
  { key: "housing", label: "Arriendo o cuota de vivienda" },
  { key: "utilities", label: "Servicios e internet" },
  { key: "food", label: "Alimentación" },
  { key: "transport", label: "Transporte" },
  { key: "health", label: "Salud y cuidado" },
  { key: "other", label: "Otros gastos" },
] as const;

type Category = (typeof categories)[number]["key"];
type Expenses = Partial<Record<Category, string>>;

function parseAmount(value: string) {
  if (value === "") return null;
  if (!/^\d+(?:\.0+)?(?:e[+-]?\d+)?$/i.test(value)) return undefined;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 ? BigInt(amount) : undefined;
}

function totalExpenses(expenses: Expenses) {
  const amounts = categories.map(({ key }) => parseAmount(expenses[key] ?? ""));
  if (amounts.some((amount) => amount === undefined)) return undefined;
  return amounts.reduce<bigint>((sum, amount) => sum + (amount ?? BigInt(0)), BigInt(0));
}

function hasInvalidAmount(expenses: Expenses) {
  return Object.values(expenses).some((value) => value !== undefined && parseAmount(value) === undefined);
}

function budgetCsv(options: Expenses[], income: bigint | undefined) {
  const totals = options.map(totalExpenses);
  if (totals.some((total) => total === undefined)) return undefined;
  const validTotals = totals.filter((total): total is bigint => total !== undefined);
  const rows = [
    ["Concepto (COP al mes)", "Opción A", ...(options.length === 2 ? ["Opción B"] : [])],
    ...categories.map(({ key, label }) => [label, ...options.map((expense) => {
      const value = expense[key] ?? "";
      return value === "" ? "" : parseAmount(value)?.toString() ?? "";
    })]),
    ["Total de gastos", ...validTotals.map((total) => total.toString())],
  ];
  if (income !== undefined) {
    rows.push(
      ["Ingreso neto", ...options.map(() => income.toString())],
      ["Saldo", ...validTotals.map((total) => (income - total).toString())],
    );
  }
  return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + rows.map((row) => row.join(";")).join("\r\n") + "\r\n");
}

function BudgetFields({ label, prefix, expenses, income, onChange }: {
  label: string;
  prefix: string;
  expenses: Expenses;
  income?: bigint;
  onChange: (expenses: Expenses) => void;
}) {
  const total = totalExpenses(expenses);
  const balance = income === undefined || total === undefined ? undefined : income - total;
  return (
    <fieldset className="min-w-0 rounded-xl border border-stone-200 p-3 sm:p-4">
      <legend className="px-1 text-sm font-semibold text-emerald-950">{label}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {categories.map(({ key, label }) => {
          const id = `budget-${prefix}-${key}`;
          const errorId = `${id}-error`;
          const value = expenses[key] ?? "";
          const invalid = parseAmount(value) === undefined;
          return (
            <label key={key} htmlFor={id} className="text-sm font-medium text-emerald-950">
              {label}
              <input id={id} type="number" min={0} max={Number.MAX_SAFE_INTEGER} step={1} inputMode="numeric"
                value={value} placeholder="0" aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined}
                onChange={(event) => onChange({ ...expenses, [key]: event.target.value })}
                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-emerald-800" />
              {invalid && (
                <span id={errorId} className="mt-1 block text-sm font-normal text-red-800">
                  Ingresa un número entero de pesos entre 0 y {formatColombianNumber(Number.MAX_SAFE_INTEGER)}.
                </span>
              )}
            </label>
          );
        })}
      </div>
      <output className="mt-4 block border-t border-stone-200 pt-3 text-sm text-emerald-950">
        Total mensual
        {total === undefined ? (
          <strong className="ml-2">Revisa los valores marcados.</strong>
        ) : (
          <strong className="ml-2 text-lg tabular-nums">$ {formatColombianNumber(total)} COP</strong>
        )}
        {balance !== undefined && (
          <span className="mt-1 block">
            {balance < BigInt(0) ? "Te faltan" : "Te quedan"}{" "}
            <strong className="tabular-nums">$ {formatColombianNumber(balance < BigInt(0) ? -balance : balance)} COP</strong> al mes
          </span>
        )}
      </output>
    </fieldset>
  );
}

export function MonthlyBudget() {
  const [first, setFirst] = useState<Expenses>({});
  const [second, setSecond] = useState<Expenses>({});
  const [comparing, setComparing] = useState(false);
  const [income, setIncome] = useState("");
  const firstTotal = totalExpenses(first);
  const secondTotal = totalExpenses(second);
  const parsedIncome = income === "" ? null : parseAmount(income);
  const invalidIncome = parsedIncome === undefined;
  const hasInvalidInput = hasInvalidAmount(first) || (comparing && hasInvalidAmount(second)) || invalidIncome;
  const hasFirstExpenses = Object.values(first).some((value) => value !== undefined && value !== "");
  const hasSecondExpenses = comparing && Object.values(second).some((value) => value !== undefined && value !== "");
  const hasComparison = hasFirstExpenses && hasSecondExpenses && !hasInvalidInput
    && firstTotal !== undefined && secondTotal !== undefined;
  const difference = hasComparison && firstTotal !== undefined && secondTotal !== undefined
    ? secondTotal - firstTotal : undefined;
  const hasBudget = hasFirstExpenses || hasSecondExpenses;
  const exportHref = hasInvalidInput || (!hasBudget && income === "") ? undefined
    : budgetCsv(comparing ? [first, second] : [first], parsedIncome ?? undefined);

  return (
    <section aria-labelledby="monthly-budget" className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
      <h2 id="monthly-budget" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Presupuesto mensual</h2>
      <p className="mt-1 text-sm text-stone-600">Ingresa valores en pesos colombianos (COP). Los campos vacíos cuentan como cero.</p>
      <label className="mt-4 block max-w-xs text-sm font-medium text-emerald-950">
        Ingreso neto mensual (opcional)
        <input type="number" min={0} max={Number.MAX_SAFE_INTEGER} step={1} inputMode="numeric" value={income}
          aria-invalid={invalidIncome} aria-describedby={invalidIncome ? "budget-income-error" : undefined}
          onChange={(event) => setIncome(event.target.value)}
          className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-emerald-800" />
        {invalidIncome && (
          <span id="budget-income-error" className="mt-1 block text-sm font-normal text-red-800">
            Ingresa un número entero de pesos entre 0 y {formatColombianNumber(Number.MAX_SAFE_INTEGER)}.
          </span>
        )}
      </label>
      {comparing && <p className="mt-1 text-sm text-stone-600">Se usa el mismo ingreso para ambas opciones.</p>}
      <label className="mt-3 flex w-fit items-center gap-2 text-sm font-medium text-emerald-950">
        <input type="checkbox" checked={comparing} onChange={(event) => setComparing(event.target.checked)} />
        Comparar con otro presupuesto
      </label>
      <div className={comparing ? "mt-4 grid gap-4 lg:grid-cols-2" : "mt-4"}>
        <BudgetFields label="Opción A" prefix="first" expenses={first}
          income={parsedIncome ?? undefined} onChange={setFirst} />
        {comparing && <BudgetFields label="Opción B" prefix="second" expenses={second}
          income={parsedIncome ?? undefined} onChange={setSecond} />}
      </div>
      {hasInvalidInput && (
        <p role="alert" className="mt-3 text-sm text-red-800">
          Corrige los valores marcados antes de comparar o descargar el presupuesto.
        </p>
      )}
      {hasComparison && difference !== undefined && (
        <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
          <p role="status">
            {difference === BigInt(0) ? "Las dos opciones tienen el mismo total mensual." :
              "La opción B cuesta $ " + formatColombianNumber(difference < BigInt(0) ? -difference : difference) + " COP " + (difference > BigInt(0) ? "más" : "menos") + " al mes que la opción A."}
          </p>
          {difference !== BigInt(0) && (
            <p className="mt-1 text-stone-700">
              Si los gastos se mantienen durante 12 meses, la opción B cuesta{" "}
              <strong className="tabular-nums">$ {formatColombianNumber((difference < BigInt(0) ? -difference : difference) * BigInt(12))} COP</strong>{" "}
              {difference > BigInt(0) ? "más" : "menos"} al año que la opción A.
            </p>
          )}
          <details className="mt-2">
            <summary className="cursor-pointer font-medium">Ver diferencias por gasto</summary>
            <p className="mt-2 text-stone-700">Cada diferencia indica cuánto cambia el gasto mensual al pasar de A a B.</p>
            <dl className="mt-2 divide-y divide-emerald-900/10">
              {categories.map(({ key, label }) => {
                const change = (parseAmount(second[key] ?? "") ?? BigInt(0))
                  - (parseAmount(first[key] ?? "") ?? BigInt(0));
                return (
                  <div key={key} className="flex flex-wrap justify-between gap-x-4 py-2">
                    <dt>{label}</dt>
                    <dd className="tabular-nums">
                      {change === BigInt(0) ? "Igual" : `$ ${formatColombianNumber(change < BigInt(0) ? -change : change)} COP ${change > BigInt(0) ? "más" : "menos"}`}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </details>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-emerald-950">
        <button type="button" onClick={() => { setFirst({}); setSecond({}); setIncome(""); }}
          className="underline underline-offset-4">Limpiar presupuesto</button>
        {exportHref && (income !== "" || hasFirstExpenses || hasSecondExpenses) && (
          <a href={exportHref} download="presupuesto-mensual.csv"
            className="underline underline-offset-4">Descargar presupuesto en CSV</a>
        )}
      </div>
    </section>
  );
}
