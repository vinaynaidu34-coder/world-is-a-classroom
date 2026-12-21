import type { AppData, ItineraryItem, Transaction } from "@/lib/expedition-schema";

export function createId() {
  return crypto.randomUUID();
}

export function parseAmount(value: string): number | null {
  if (value.trim() === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : Number.NaN;
}

export function parseLinks(value: string) {
  return value
    .split("\n")
    .map((link) => link.trim())
    .filter(Boolean);
}

export function parseTags(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "Date not set";
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat(
    "en",
    options ?? {
      day: "numeric",
      month: "short",
      year: "numeric",
    },
  ).format(parsed);
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function labelize(value: string) {
  return value
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function compareItinerary(a: ItineraryItem, b: ItineraryItem) {
  if (!a.date && !b.date) return a.title.localeCompare(b.title);
  if (!a.date) return 1;
  if (!b.date) return -1;
  return a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
}

export function getUpcomingItems(items: ItineraryItem[]) {
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return [...items]
    .filter(
      (item) =>
        item.status !== "cancelled" && item.status !== "completed" && item.date >= localToday,
    )
    .sort(compareItinerary)
    .slice(0, 5);
}

export type CurrencyTotals = {
  currency: string;
  expenses: number;
  income: number;
  balance: number;
};

export function summarizeTransactions(transactions: Transaction[]): CurrencyTotals[] {
  const totals = new Map<string, CurrencyTotals>();
  for (const transaction of transactions) {
    const current = totals.get(transaction.currency) ?? {
      currency: transaction.currency,
      expenses: 0,
      income: 0,
      balance: 0,
    };
    if (transaction.type === "expense") current.expenses += transaction.amount;
    else current.income += transaction.amount;
    current.balance = current.income - current.expenses;
    totals.set(transaction.currency, current);
  }
  return [...totals.values()].sort((a, b) => a.currency.localeCompare(b.currency));
}

export function getBudgetSnapshot(data: AppData) {
  const currency = data.expedition.budgetCurrency;
  const totals = summarizeTransactions(data.transactions);
  const primary = totals.find((total) => total.currency === currency) ?? {
    currency,
    expenses: 0,
    income: 0,
    balance: 0,
  };
  const target = data.expedition.targetBudget;
  return {
    ...primary,
    target,
    remaining: target === null ? null : target + primary.income - primary.expenses,
    otherCurrencies: totals.filter((total) => total.currency !== currency),
  };
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}