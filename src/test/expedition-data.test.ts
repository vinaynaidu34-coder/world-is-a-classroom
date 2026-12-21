import { describe, expect, it } from "vitest";

import {
  appDataSchema,
  createEmptyData,
  createExportEnvelope,
  parseExport,
  type Transaction,
} from "@/lib/expedition-schema";
import { compareItinerary, getBudgetSnapshot, summarizeTransactions } from "@/lib/expedition-utils";

const transaction = (overrides: Partial<Transaction>): Transaction => ({
  id: crypto.randomUUID(),
  type: "expense",
  amount: 10,
  currency: "USD",
  category: "Test",
  date: "2026-01-01",
  notes: "",
  ...overrides,
});

describe("local notebook data", () => {
  it("round-trips every user-data section through a JSON export", () => {
    const data = createEmptyData();
    data.expedition.daysElapsed = 12;
    data.itinerary.push({
      id: "destination-1",
      kind: "destination",
      title: "Test destination",
      date: "2027-01-01",
      endDate: "",
      country: "Test country",
      cityRegion: "",
      category: "Learning",
      status: "idea",
      notes: "",
      estimatedCost: null,
      estimatedCurrency: "USD",
      links: [],
    });
    data.places.push({
      id: "place-1",
      type: "festival",
      name: "Test festival",
      country: "",
      cityRegion: "",
      sourceName: "",
      sourceUrl: "",
      verification: "unverified",
      notes: "",
    });
    data.journal.push({
      id: "journal-1",
      date: "2026-01-01",
      title: "Test entry",
      location: "",
      tags: ["question"],
      text: "Observation",
      imageUrl: "",
    });
    data.transactions.push(transaction({ id: "transaction-1" }));
    data.research.push({
      id: "research-1",
      sourceTitle: "Test source",
      url: "https://example.org",
      dateAccessed: "2026-01-01",
      topic: "Test",
      confidence: "cross-checked",
      sourcedFacts: "Fact",
      personalObservations: "Observation",
    });

    const restored = parseExport(JSON.stringify(createExportEnvelope(data)));

    expect(restored).toEqual(data);
    expect(appDataSchema.parse(restored)).toEqual(data);
  });

  it("rejects malformed imports instead of replacing local data", () => {
    expect(() => parseExport("{}")).toThrow(/not compatible/);
    expect(() => parseExport("not json")).toThrow(/not valid JSON/);
  });

  it("keeps totals separate by currency", () => {
    const totals = summarizeTransactions([
      transaction({ amount: 20, currency: "USD" }),
      transaction({ type: "income", amount: 5, currency: "USD" }),
      transaction({ amount: 100, currency: "EUR" }),
    ]);

    expect(totals).toEqual([
      { currency: "EUR", expenses: 100, income: 0, balance: -100 },
      { currency: "USD", expenses: 20, income: 5, balance: -15 },
    ]);
  });

  it("calculates remaining as target plus income minus expenses in target currency", () => {
    const data = createEmptyData();
    data.expedition.targetBudget = 1000;
    data.expedition.budgetCurrency = "USD";
    data.transactions = [
      transaction({ amount: 250 }),
      transaction({ type: "income", amount: 50 }),
      transaction({ amount: 900, currency: "EUR" }),
    ];

    const snapshot = getBudgetSnapshot(data);

    expect(snapshot.remaining).toBe(800);
    expect(snapshot.otherCurrencies.map((total) => total.currency)).toEqual(["EUR"]);
  });

  it("sorts dated itinerary records chronologically and undated records last", () => {
    const base = createEmptyData().itinerary;
    void base;
    const make = (id: string, date: string, title = id) => ({
      id,
      kind: "activity" as const,
      title,
      date,
      endDate: "",
      country: "",
      cityRegion: "",
      category: "",
      status: "idea" as const,
      notes: "",
      estimatedCost: null,
      estimatedCurrency: "USD",
      links: [],
    });
    const sorted = [
      make("later", "2027-02-01"),
      make("undated", ""),
      make("first", "2026-01-01"),
    ].sort(compareItinerary);
    expect(sorted.map((item) => item.id)).toEqual(["first", "later", "undated"]);
  });
});