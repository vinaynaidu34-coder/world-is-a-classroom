import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Coins, Plus, Scale, WalletCards } from "lucide-react";
import { toast } from "sonner";

import {
  ConfirmDelete,
  EmptyState,
  Field,
  FormErrorSummary,
  PageHeader,
  RecordActions,
  SectionHeading,
  inputClassName,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { transactionSchema, type Transaction } from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";
import {
  createId,
  formatDate,
  formatMoney,
  getBudgetSnapshot,
  parseAmount,
  summarizeTransactions,
} from "@/lib/expedition-utils";

const description =
  "Track a target, expenses, and income by currency. No exchange rates are fetched and different currencies are never combined.";

export const Route = createFileRoute("/budget")({
  head: () => ({
    meta: [
      { title: "Budget | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Expedition Budget | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BudgetPage,
});

function localToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function newTransaction(type: Transaction["type"], currency: string): Transaction {
  return {
    id: createId(),
    type,
    amount: Number.NaN,
    currency,
    category: "",
    date: localToday(),
    notes: "",
  };
}

function BudgetPage() {
  const { data, updateData } = useExpeditionStore();
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<Transaction>(() =>
    newTransaction("expense", data.expedition.budgetCurrency),
  );
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetAmount, setTargetAmount] = useState<number | null>(data.expedition.targetBudget);
  const [targetCurrency, setTargetCurrency] = useState(data.expedition.budgetCurrency);
  const [targetError, setTargetError] = useState<string | null>(null);
  const budget = getBudgetSnapshot(data);
  const totals = summarizeTransactions(data.transactions);
  const transactions = [...data.transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.category.localeCompare(a.category),
  );

  function openEditor(type: Transaction["type"], transaction?: Transaction) {
    setForm(
      transaction ? { ...transaction } : newTransaction(type, data.expedition.budgetCurrency),
    );
    setError(null);
    setEditorOpen(true);
  }
  function saveTransaction(event: React.FormEvent) {
    event.preventDefault();
    const result = transactionSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the transaction.");
      return;
    }
    const exists = data.transactions.some((transaction) => transaction.id === form.id);
    updateData((current) => ({
      ...current,
      transactions: exists
        ? current.transactions.map((transaction) =>
            transaction.id === form.id ? result.data : transaction,
          )
        : [...current.transactions, result.data],
    }));
    setEditorOpen(false);
    toast.success(
      `${form.type === "expense" ? "Expense" : "Income"} ${exists ? "updated" : "added"}`,
    );
  }
  function openTarget() {
    setTargetAmount(data.expedition.targetBudget);
    setTargetCurrency(data.expedition.budgetCurrency);
    setTargetError(null);
    setTargetOpen(true);
  }
  function saveTarget(event: React.FormEvent) {
    event.preventDefault();
    if (targetAmount !== null && (!Number.isFinite(targetAmount) || targetAmount < 0)) {
      setTargetError("Enter a valid non-negative target or leave it blank.");
      return;
    }
    if (!/^[A-Za-z]{3}$/.test(targetCurrency)) {
      setTargetError("Use a three-letter currency code, such as USD or EUR.");
      return;
    }
    updateData((current) => ({
      ...current,
      expedition: {
        ...current.expedition,
        targetBudget: targetAmount,
        budgetCurrency: targetCurrency.toUpperCase(),
      },
    }));
    setTargetOpen(false);
    toast.success("Budget target saved");
  }

  return (
    <>
      <PageHeader
        eyebrow="Expedition ledger"
        title="Budget"
        description={description}
        actions={
          <>
            <Button variant="outline" onClick={openTarget}>
              Edit target
            </Button>
            <Button variant="outline" onClick={() => openEditor("income")}>
              <Plus aria-hidden="true" />
              Add income
            </Button>
            <Button onClick={() => openEditor("expense")}>
              <Plus aria-hidden="true" />
              Add expense
            </Button>
          </>
        }
      />

      <section
        aria-label={`Budget totals in ${budget.currency}`}
        className="mb-8 grid overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="border-b border-border p-5 sm:border-r xl:border-b-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Target · {budget.currency}
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold">
            {budget.target === null ? "Not set" : formatMoney(budget.target, budget.currency)}
          </p>
        </div>
        <div className="border-b border-border p-5 xl:border-b-0 xl:border-r">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Expenses · {budget.currency}
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold">
            {formatMoney(budget.expenses, budget.currency)}
          </p>
        </div>
        <div className="border-b border-border p-5 sm:border-b-0 sm:border-r">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Income · {budget.currency}
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold">
            {formatMoney(budget.income, budget.currency)}
          </p>
        </div>
        <div className="bg-secondary/50 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Remaining · {budget.currency}
          </p>
          <p className="mt-2 font-serif text-2xl font-semibold">
            {budget.remaining === null
              ? "Set a target"
              : formatMoney(budget.remaining, budget.currency)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Target + income − expenses</p>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="ledger-heading">
          <SectionHeading
            title="Ledger"
            description={`${transactions.length} ${transactions.length === 1 ? "record" : "records"}, newest first.`}
          />
          {transactions.length ? (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              {transactions.map((transaction) => (
                <article
                  key={transaction.id}
                  data-testid={`transaction-${transaction.id}`}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 border-b border-border p-4 last:border-0 sm:items-center"
                >
                  <span
                    className={`mt-1 flex size-9 items-center justify-center rounded-full sm:mt-0 ${transaction.type === "expense" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}`}
                  >
                    {transaction.type === "expense" ? (
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    ) : (
                      <ArrowDownLeft className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3">
                      <h3 className="font-medium">{transaction.category}</h3>
                      <span className="text-sm font-semibold">
                        {transaction.type === "expense" ? "−" : "+"}
                        {formatMoney(transaction.amount, transaction.currency)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {transaction.type === "expense" ? "Expense" : "Income"} ·{" "}
                      {formatDate(transaction.date)}
                    </p>
                    {transaction.notes ? (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                        {transaction.notes}
                      </p>
                    ) : null}
                  </div>
                  <RecordActions
                    name={`${transaction.category} ${transaction.type}`}
                    onEdit={() => openEditor(transaction.type, transaction)}
                    onDelete={() => setDeleting(transaction)}
                  />
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={WalletCards}
              title="No expenses or income recorded"
              description="Your ledger starts empty. Add only real records; no sample amounts have been entered for you."
              action={
                <Button onClick={() => openEditor("expense")}>
                  <Plus aria-hidden="true" />
                  Add first expense
                </Button>
              }
            />
          )}
        </section>
        <aside
          aria-labelledby="currency-heading"
          className="h-fit rounded-lg border border-border bg-card p-5"
        >
          <div className="flex items-center gap-2">
            <Scale className="size-5 text-primary" aria-hidden="true" />
            <h2 id="currency-heading" className="font-serif text-xl font-semibold">
              Currency totals
            </h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Each currency stands alone. Add conversions manually as separate records only if you
            have a reliable rate.
          </p>
          {totals.length ? (
            <dl className="mt-5 space-y-4">
              {totals.map((total) => (
                <div key={total.currency} className="rounded-md bg-secondary/55 p-3">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {total.currency}
                  </dt>
                  <dd className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <span>
                      Expenses
                      <br />
                      <strong>{formatMoney(total.expenses, total.currency)}</strong>
                    </span>
                    <span>
                      Income
                      <br />
                      <strong>{formatMoney(total.income, total.currency)}</strong>
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">
              Totals appear after your first ledger record.
            </p>
          )}
        </aside>
      </div>

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {data.transactions.some((transaction) => transaction.id === form.id) ? "Edit" : "Add"}{" "}
              {form.type}
            </DialogTitle>
            <DialogDescription>
              Record one actual transaction. Amounts are never converted automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveTransaction} className="space-y-5">
            <FormErrorSummary message={error} />
            <Field id="transaction-type" label="Record type">
              <Select
                value={form.type}
                onValueChange={(value: Transaction["type"]) => setForm({ ...form, type: value })}
              >
                <SelectTrigger id="transaction-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
              <Field id="transaction-amount" label="Amount" required>
                <input
                  id="transaction-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  className={inputClassName}
                  value={Number.isFinite(form.amount) ? form.amount : ""}
                  onChange={(event) =>
                    setForm({ ...form, amount: parseAmount(event.target.value) ?? Number.NaN })
                  }
                  required
                />
              </Field>
              <Field id="transaction-currency" label="Currency" required>
                <input
                  id="transaction-currency"
                  className={inputClassName}
                  value={form.currency}
                  onChange={(event) =>
                    setForm({ ...form, currency: event.target.value.toUpperCase() })
                  }
                  maxLength={3}
                  pattern="[A-Za-z]{3}"
                  required
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="transaction-category" label="Category" required>
                <input
                  id="transaction-category"
                  className={inputClassName}
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  placeholder="e.g. Lodging"
                  maxLength={80}
                  required
                />
              </Field>
              <Field id="transaction-date" label="Date" required>
                <input
                  id="transaction-date"
                  type="date"
                  className={inputClassName}
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                  required
                />
              </Field>
            </div>
            <Field id="transaction-notes" label="Notes">
              <Textarea
                id="transaction-notes"
                rows={4}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                maxLength={3000}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save {form.type}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={targetOpen} onOpenChange={setTargetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit budget target</DialogTitle>
            <DialogDescription>
              Leave the amount blank if you have not set one. Changing currency does not convert
              existing records.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveTarget} className="space-y-5">
            <FormErrorSummary message={targetError} />
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
              <Field id="target-amount" label="Target amount" hint="Optional">
                <input
                  id="target-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClassName}
                  value={targetAmount ?? ""}
                  onChange={(event) => setTargetAmount(parseAmount(event.target.value))}
                />
              </Field>
              <Field id="target-currency" label="Currency">
                <input
                  id="target-currency"
                  className={inputClassName}
                  value={targetCurrency}
                  onChange={(event) => setTargetCurrency(event.target.value.toUpperCase())}
                  maxLength={3}
                  required
                />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTargetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save target</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDelete
        name={deleting ? `${deleting.category} ${deleting.type}` : ""}
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onConfirm={() => {
          if (!deleting) return;
          updateData((current) => ({
            ...current,
            transactions: current.transactions.filter(
              (transaction) => transaction.id !== deleting.id,
            ),
          }));
          toast.success("Ledger record deleted");
          setDeleting(null);
        }}
      />
    </>
  );
}