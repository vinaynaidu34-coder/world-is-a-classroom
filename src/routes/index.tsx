import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  Compass,
  MapPin,
  NotebookPen,
  Pencil,
  Route as RouteIcon,
  WalletCards,
} from "lucide-react";
import { toast } from "sonner";

import {
  EmptyState,
  Field,
  FormErrorSummary,
  PageHeader,
  SectionHeading,
  StatusBadge,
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
import { expeditionSchema, expeditionStatuses, type Expedition } from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";
import {
  formatDate,
  formatMoney,
  getBudgetSnapshot,
  getUpcomingItems,
  labelize,
} from "@/lib/expedition-utils";

const description =
  "Expedition status, upcoming milestones, destination plans, budget, and recent field notes.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `Overview | World Is a Classroom` },
      { name: "description", content: description },
      { property: "og:title", content: "Expedition Overview | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OverviewPage,
});

function OverviewPage() {
  const { data, updateData } = useExpeditionStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<Expedition>(data.expedition);
  const [error, setError] = useState<string | null>(null);
  const upcoming = getUpcomingItems(data.itinerary);
  const destinations = data.itinerary.filter(
    (item) => item.kind === "destination" && item.status !== "cancelled",
  );
  const journal = [...data.journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const budget = getBudgetSnapshot(data);

  function openEditor() {
    setForm(data.expedition);
    setError(null);
    setDialogOpen(true);
  }

  function saveExpedition(event: React.FormEvent) {
    event.preventDefault();
    const result = expeditionSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the expedition details.");
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError("The end date must be on or after the start date.");
      return;
    }
    updateData((current) => ({ ...current, expedition: result.data }));
    setDialogOpen(false);
    toast.success("Expedition details saved");
  }

  return (
    <>
      <PageHeader
        eyebrow="Command center · Batch 1"
        title="Your expedition, at a glance"
        description="A quiet home base for the route, ideas, research, and lessons you gather along the way. Nothing here is confirmed unless you mark it so."
        actions={
          <Button onClick={openEditor}>
            <Pencil aria-hidden="true" />
            Edit expedition
          </Button>
        }
      />

      <section
        aria-labelledby="expedition-status"
        className="mb-8 overflow-hidden rounded-xl border border-primary/25 bg-card shadow-sm"
      >
        <div className="grid lg:grid-cols-[1.35fr_1fr]">
          <div className="relative p-6 sm:p-8">
            <div className="mb-8 flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Field log · 001
              </span>
              <StatusBadge tone="accent">{labelize(data.expedition.status)}</StatusBadge>
            </div>
            <h2
              id="expedition-status"
              className="max-w-xl font-serif text-3xl font-semibold leading-tight sm:text-4xl"
            >
              {data.expedition.title}
            </h2>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Compass className="size-4 text-primary" aria-hidden="true" />A multi-month journey of
              culture, curiosity, and place.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm">
              <div>
                <span className="block text-xs uppercase tracking-wider text-muted-foreground">
                  Starts
                </span>
                <span className="mt-1 block font-medium">
                  {formatDate(data.expedition.startDate)}
                </span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-wider text-muted-foreground">
                  Ends
                </span>
                <span className="mt-1 block font-medium">
                  {formatDate(data.expedition.endDate)}
                </span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 border-t border-border bg-secondary/55 lg:border-l lg:border-t-0">
            <div className="flex flex-col justify-center border-r border-border p-6">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Days elapsed
              </span>
              <span className="mt-2 font-serif text-4xl font-semibold">
                {data.expedition.daysElapsed ?? "—"}
              </span>
              <span className="mt-2 text-xs text-muted-foreground">Set this yourself</span>
            </div>
            <div className="flex flex-col justify-center p-6">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Days remaining
              </span>
              <span className="mt-2 font-serif text-4xl font-semibold">
                {data.expedition.daysRemaining ?? "—"}
              </span>
              <span className="mt-2 text-xs text-muted-foreground">Set this yourself</span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-8 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-8">
          <section aria-labelledby="upcoming-heading">
            <SectionHeading
              title="Next milestones"
              description="Dated, active itinerary items in chronological order."
              action={
                <Link
                  to="/itinerary"
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  Full itinerary
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {upcoming.length ? (
              <ol className="overflow-hidden rounded-lg border border-border bg-card">
                {upcoming.map((item) => (
                  <li
                    key={item.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-border p-4 last:border-0"
                  >
                    <div className="flex size-11 items-center justify-center rounded-md bg-secondary text-primary">
                      <CalendarDays className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {formatDate(item.date)}
                        {item.cityRegion ? ` · ${item.cityRegion}` : ""}
                      </p>
                    </div>
                    <StatusBadge>{item.status}</StatusBadge>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon={RouteIcon}
                title="No upcoming milestones"
                description="Add a destination or activity with a future date to build your route."
                action={
                  <Button asChild variant="outline">
                    <Link to="/itinerary">Plan a milestone</Link>
                  </Button>
                }
              />
            )}
          </section>

          <section aria-labelledby="journal-heading">
            <SectionHeading
              title="Recent journal entries"
              description="Your latest observations and reflections."
              action={
                <Link
                  to="/journal"
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  Open journal
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />
            {journal.length ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {journal.map((entry) => (
                  <Link
                    to="/journal"
                    key={entry.id}
                    className="rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/50"
                  >
                    <time className="text-xs text-muted-foreground">{formatDate(entry.date)}</time>
                    <h3 className="mt-2 font-serif font-semibold">{entry.title}</h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                      {entry.text}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={NotebookPen}
                title="Your first page is waiting"
                description="Record a place, a question, or something the journey taught you."
                action={
                  <Button asChild variant="outline">
                    <Link to="/journal">Write an entry</Link>
                  </Button>
                }
              />
            )}
          </section>
        </div>

        <div className="space-y-8">
          <section aria-labelledby="destinations-heading">
            <SectionHeading
              title="Destination plans"
              description={`${destinations.length} active ${destinations.length === 1 ? "destination" : "destinations"} in your notebook.`}
            />
            {destinations.length ? (
              <div className="space-y-2">
                {destinations.slice(0, 4).map((item) => (
                  <Link
                    to="/itinerary"
                    key={item.id}
                    className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 hover:border-primary/50"
                  >
                    <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {[item.cityRegion, item.country].filter(Boolean).join(", ") ||
                          "Location details not added"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={MapPin}
                title="No destinations yet"
                description="Start with a place you want to learn from."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link to="/itinerary">Add destination</Link>
                  </Button>
                }
              />
            )}
          </section>

          <section
            aria-labelledby="budget-heading"
            className="rounded-lg border border-border bg-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="budget-heading" className="font-serif text-xl font-semibold">
                  Budget snapshot
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Totals in {budget.currency}; no currency conversion.
                </p>
              </div>
              <WalletCards className="size-5 text-primary" aria-hidden="true" />
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Target budget</dt>
                <dd className="font-medium">
                  {budget.target === null ? "Not set" : formatMoney(budget.target, budget.currency)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Recorded expenses</dt>
                <dd className="font-medium">{formatMoney(budget.expenses, budget.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Recorded income</dt>
                <dd className="font-medium">{formatMoney(budget.income, budget.currency)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-border pt-3">
                <dt className="font-medium">Remaining</dt>
                <dd className="font-semibold">
                  {budget.remaining === null
                    ? "Set a target"
                    : formatMoney(budget.remaining, budget.currency)}
                </dd>
              </div>
            </dl>
            {budget.otherCurrencies.length ? (
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Other currencies are listed in Budget and excluded from these totals.
              </p>
            ) : null}
            <Button asChild variant="outline" size="sm" className="mt-5 w-full">
              <Link to="/budget">
                Open budget
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </section>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit expedition</DialogTitle>
            <DialogDescription>
              Dates and day counts are your own planning fields; blank values are welcome.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveExpedition} className="space-y-5">
            <FormErrorSummary message={error} />
            <Field id="expedition-title" label="Expedition name" required>
              <input
                id="expedition-title"
                className={inputClassName}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                maxLength={120}
                required
              />
            </Field>
            <Field id="expedition-status-field" label="Status">
              <Select
                value={form.status}
                onValueChange={(value: Expedition["status"]) => setForm({ ...form, status: value })}
              >
                <SelectTrigger id="expedition-status-field">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {expeditionStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {labelize(status)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="expedition-start" label="Start date">
                <input
                  id="expedition-start"
                  type="date"
                  className={inputClassName}
                  value={form.startDate}
                  onChange={(event) => setForm({ ...form, startDate: event.target.value })}
                />
              </Field>
              <Field id="expedition-end" label="End date">
                <input
                  id="expedition-end"
                  type="date"
                  className={inputClassName}
                  value={form.endDate}
                  onChange={(event) => setForm({ ...form, endDate: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="days-elapsed" label="Days elapsed" hint="Editable">
                <input
                  id="days-elapsed"
                  type="number"
                  min="0"
                  step="1"
                  className={inputClassName}
                  value={form.daysElapsed ?? ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      daysElapsed: event.target.value === "" ? null : Number(event.target.value),
                    })
                  }
                />
              </Field>
              <Field id="days-remaining" label="Days remaining" hint="Editable">
                <input
                  id="days-remaining"
                  type="number"
                  min="0"
                  step="1"
                  className={inputClassName}
                  value={form.daysRemaining ?? ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      daysRemaining: event.target.value === "" ? null : Number(event.target.value),
                    })
                  }
                />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save expedition</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}