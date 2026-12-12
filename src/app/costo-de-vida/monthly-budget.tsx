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
type Expenses = Partial<Record<Category, number>>;

function totalExpenses(expenses: Expenses) {
  return categories.reduce((sum, { key }) => sum + (expenses[key] ?? 0), 0);
}

function budgetCsv(options: Expenses[], income: number | undefined) {
  const totals = options.map(totalExpenses);
  const rows = [
    ["Concepto (COP al mes)", "Opción A", ...(options.length === 2 ? ["Opción B"] : [])],
    ...categories.map(({ key, label }) => [label, ...options.map((expense) => expense[key] ?? "")]),
    ["Total de gastos", ...totals],
  ];
  if (income !== undefined) {
    rows.push(["Ingreso neto", ...options.map(() => income)], ["Saldo", ...totals.map((total) => income - total)]);
  }
  return "data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + rows.map((row) => row.join(";")).join("\r\n") + "\r\n");
}

function readAmount(amount: number) {
  return Number.isSafeInteger(amount) ? Math.max(0, amount) : undefined;
}

function BudgetFields({ label, expenses, income, onChange }: {
  label: string;
  expenses: Expenses;
  income?: number;
  onChange: (expenses: Expenses) => void;
}) {
  const total = totalExpenses(expenses);
  const balance = income === undefined ? undefined : income - total;
  return (
    <fieldset className="min-w-0 rounded-xl border border-stone-200 p-3 sm:p-4">
      <legend className="px-1 text-sm font-semibold text-emerald-950">{label}</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {categories.map(({ key, label }) => (
          <label key={key} className="text-sm font-medium text-emerald-950">
            {label}
            <input type="number" min={0} step={1} inputMode="numeric" value={expenses[key] ?? ""} placeholder="0"
              onChange={(event) => {
                onChange({ ...expenses, [key]: readAmount(event.target.valueAsNumber) });
              }}
              className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-emerald-800" />
          </label>
        ))}
      </div>
      <output className="mt-4 block border-t border-stone-200 pt-3 text-sm text-emerald-950">
        Total mensual <strong className="ml-2 text-lg tabular-nums">$ {formatColombianNumber(total)} COP</strong>
        {balance !== undefined && (
          <span className="mt-1 block">
            {balance < 0 ? "Te faltan" : "Te quedan"}{" "}
            <strong className="tabular-nums">$ {formatColombianNumber(Math.abs(balance))} COP</strong> al mes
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
  const [income, setIncome] = useState<number>();
  const difference = totalExpenses(second) - totalExpenses(first);
  const hasFirstExpenses = Object.values(first).some((value) => value !== undefined);
  const hasSecondExpenses = comparing && Object.values(second).some((value) => value !== undefined);
  const hasComparison = hasFirstExpenses && hasSecondExpenses;

  return (
    <section aria-labelledby="monthly-budget" className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
      <h2 id="monthly-budget" tabIndex={-1} className="scroll-mt-4 font-editorial text-2xl text-emerald-950">Presupuesto mensual</h2>
      <p className="mt-1 text-sm text-stone-600">Ingresa valores en pesos colombianos (COP). Los campos vacíos cuentan como cero.</p>
      <label className="mt-4 block max-w-xs text-sm font-medium text-emerald-950">
        Ingreso neto mensual (opcional)
        <input type="number" min={0} step={1} inputMode="numeric" value={income ?? ""}
          onChange={(event) => setIncome(readAmount(event.target.valueAsNumber))}
          className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-emerald-800" />
      </label>
      {comparing && <p className="mt-1 text-sm text-stone-600">Se usa el mismo ingreso para ambas opciones.</p>}
      <label className="mt-3 flex w-fit items-center gap-2 text-sm font-medium text-emerald-950">
        <input type="checkbox" checked={comparing} onChange={(event) => setComparing(event.target.checked)} />
        Comparar con otro presupuesto
      </label>
      <div className={comparing ? "mt-4 grid gap-4 lg:grid-cols-2" : "mt-4"}>
        <BudgetFields label="Opción A" expenses={first} income={income} onChange={setFirst} />
        {comparing && <BudgetFields label="Opción B" expenses={second} income={income} onChange={setSecond} />}
      </div>
      {hasComparison && (
        <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
          <p role="status">
            {difference === 0 ? "Las dos opciones tienen el mismo total mensual." :
              "La opción B cuesta $ " + formatColombianNumber(Math.abs(difference)) + " COP " + (difference > 0 ? "más" : "menos") + " al mes que la opción A."}
          </p>
          {difference !== 0 && (
            <p className="mt-1 text-stone-700">
              Si los gastos se mantienen durante 12 meses, la opción B cuesta{" "}
              <strong className="tabular-nums">$ {formatColombianNumber(Math.abs(difference) * 12)} COP</strong>{" "}
              {difference > 0 ? "más" : "menos"} al año que la opción A.
            </p>
          )}
          <details className="mt-2">
            <summary className="cursor-pointer font-medium">Ver diferencias por gasto</summary>
            <p className="mt-2 text-stone-700">Cada diferencia indica cuánto cambia el gasto mensual al pasar de A a B.</p>
            <dl className="mt-2 divide-y divide-emerald-900/10">
              {categories.map(({ key, label }) => {
                const change = (second[key] ?? 0) - (first[key] ?? 0);
                return (
                  <div key={key} className="flex flex-wrap justify-between gap-x-4 py-2">
                    <dt>{label}</dt>
                    <dd className="tabular-nums">
                      {change === 0 ? "Igual" : `$ ${formatColombianNumber(Math.abs(change))} COP ${change > 0 ? "más" : "menos"}`}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </details>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-emerald-950">
        <button type="button" onClick={() => { setFirst({}); setSecond({}); setIncome(undefined); }}
          className="underline underline-offset-4">Limpiar presupuesto</button>
        {(income !== undefined || hasFirstExpenses || hasSecondExpenses) && (
          <a href={budgetCsv(comparing ? [first, second] : [first], income)} download="presupuesto-mensual.csv"
            className="underline underline-offset-4">Descargar presupuesto en CSV</a>
        )}
      </div>
    </section>
  );
}
