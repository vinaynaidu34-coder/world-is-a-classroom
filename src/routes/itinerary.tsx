import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, MapPin, Plus, Search, Waypoints } from "lucide-react";
import { toast } from "sonner";

import {
  ConfirmDelete,
  EmptyState,
  Field,
  FormErrorSummary,
  PageHeader,
  RecordActions,
  SourceLink,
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
import { Textarea } from "@/components/ui/textarea";
import {
  itineraryItemSchema,
  itineraryStatuses,
  type ItineraryItem,
} from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";
import {
  compareItinerary,
  createId,
  formatDate,
  formatMoney,
  labelize,
  parseAmount,
  parseLinks,
} from "@/lib/expedition-utils";

const description =
  "Build a chronological route of destinations and activities, with plans clearly separated from bookings.";

type Filters = { q?: string | undefined; kind?: string | undefined; status?: string | undefined };

export const Route = createFileRoute("/itinerary")({
  validateSearch: (search: Record<string, unknown>): Filters => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    kind: typeof search["kind"] === "string" ? search["kind"] : undefined,
    status: typeof search["status"] === "string" ? search["status"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Itinerary | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Expedition Itinerary | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ItineraryPage,
});

function newItem(kind: ItineraryItem["kind"], currency: string): ItineraryItem {
  return {
    id: createId(),
    kind,
    title: "",
    date: "",
    endDate: "",
    country: "",
    cityRegion: "",
    category: kind === "destination" ? "Destination" : "Cultural visit",
    status: "idea",
    notes: "",
    estimatedCost: null,
    estimatedCurrency: currency,
    links: [],
  };
}

function ItineraryPage() {
  const { data, updateData } = useExpeditionStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ItineraryItem>(() =>
    newItem("destination", data.expedition.budgetCurrency),
  );
  const [linksText, setLinksText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ItineraryItem | null>(null);

  const query = search.q ?? "";
  const kind = ["all", "destination", "activity"].includes(search.kind ?? "")
    ? search.kind!
    : "all";
  const status = ["all", ...itineraryStatuses].includes(search.status ?? "")
    ? search.status!
    : "all";
  const filtered = data.itinerary
    .filter((item) => {
      const haystack =
        `${item.title} ${item.country} ${item.cityRegion} ${item.category} ${item.notes}`.toLowerCase();
      return (
        (!query || haystack.includes(query.toLowerCase())) &&
        (kind === "all" || item.kind === kind) &&
        (status === "all" || item.status === status)
      );
    })
    .sort(compareItinerary);
  const hasFilters = Boolean(query || kind !== "all" || status !== "all");

  function setFilter(key: keyof Filters, value: string) {
    navigate({ to: ".", search: (previous) => ({ ...previous, [key]: value || undefined }) });
  }

  function openEditor(kind: ItineraryItem["kind"], item?: ItineraryItem) {
    const next = item
      ? { ...item, links: [...item.links] }
      : newItem(kind, data.expedition.budgetCurrency);
    setForm(next);
    setLinksText(next.links.join("\n"));
    setError(null);
    setEditorOpen(true);
  }

  function saveItem(event: React.FormEvent) {
    event.preventDefault();
    const candidate = { ...form, links: parseLinks(linksText) };
    const result = itineraryItemSchema.safeParse(candidate);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the itinerary details.");
      return;
    }
    if (form.date && form.endDate && form.endDate < form.date) {
      setError("The end date must be on or after the start date.");
      return;
    }
    const exists = data.itinerary.some((item) => item.id === result.data.id);
    updateData((current) => ({
      ...current,
      itinerary: exists
        ? current.itinerary.map((item) => (item.id === result.data.id ? result.data : item))
        : [...current.itinerary, result.data],
    }));
    setEditorOpen(false);
    toast.success(`${labelize(result.data.kind)} ${exists ? "updated" : "added"}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Route & rhythm"
        title="Itinerary"
        description={description}
        actions={
          <>
            <Button variant="outline" onClick={() => openEditor("activity")}>
              <Plus aria-hidden="true" />
              Add activity
            </Button>
            <Button onClick={() => openEditor("destination")}>
              <Plus aria-hidden="true" />
              Add destination
            </Button>
          </>
        }
      />

      <section
        aria-label="Itinerary filters"
        className="mb-7 grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_180px_180px]"
      >
        <div>
          <label
            htmlFor="itinerary-search"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Search itinerary
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="itinerary-search"
              type="search"
              className={`${inputClassName} pl-9`}
              placeholder="Place, category, or note"
              value={query}
              onChange={(event) => setFilter("q", event.target.value)}
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="kind-filter"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Record type
          </label>
          <Select
            value={kind}
            onValueChange={(value) => setFilter("kind", value === "all" ? "" : value)}
          >
            <SelectTrigger id="kind-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All records</SelectItem>
              <SelectItem value="destination">Destinations</SelectItem>
              <SelectItem value="activity">Activities</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label
            htmlFor="status-filter"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            value={status}
            onValueChange={(value) => setFilter("status", value === "all" ? "" : value)}
          >
            <SelectTrigger id="status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {itineraryStatuses.map((value) => (
                <SelectItem key={value} value={value}>
                  {labelize(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          {filtered.length} {filtered.length === 1 ? "record" : "records"} · chronological, undated
          last
        </p>
        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ to: "/itinerary", search: {} })}
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      {filtered.length ? (
        <ol className="relative space-y-4 before:absolute before:bottom-5 before:left-[27px] before:top-5 before:w-px before:bg-border sm:before:left-[35px]">
          {filtered.map((item) => (
            <li
              key={item.id}
              data-testid={`itinerary-${item.id}`}
              className="relative grid grid-cols-[56px_minmax(0,1fr)] gap-3 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-5"
            >
              <div className="z-10 flex size-14 items-center justify-center rounded-full border border-border bg-background text-primary sm:size-[72px]">
                {item.kind === "destination" ? (
                  <MapPin className="size-5" aria-hidden="true" />
                ) : (
                  <CalendarDays className="size-5" aria-hidden="true" />
                )}
              </div>
              <article className="rounded-lg border border-border bg-card p-4 shadow-xs sm:p-5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <StatusBadge
                        tone={
                          item.status === "booked"
                            ? "success"
                            : item.status === "cancelled"
                              ? "danger"
                              : item.status === "planned"
                                ? "accent"
                                : "neutral"
                        }
                      >
                        {item.status}
                      </StatusBadge>
                      <span className="text-xs uppercase tracking-wider text-muted-foreground">
                        {item.kind}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl font-semibold">{item.title}</h2>
                  </div>
                  <RecordActions
                    name={item.title}
                    onEdit={() => openEditor(item.kind, item)}
                    onDelete={() => setDeleting(item)}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span>
                    {formatDate(item.date)}
                    {item.endDate && item.endDate !== item.date
                      ? ` – ${formatDate(item.endDate)}`
                      : ""}
                  </span>
                  {[item.cityRegion, item.country].filter(Boolean).length ? (
                    <span>{[item.cityRegion, item.country].filter(Boolean).join(", ")}</span>
                  ) : null}
                  {item.category ? <span>{item.category}</span> : null}
                </div>
                {item.notes ? (
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {item.notes}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-3 text-sm">
                  <span className="text-muted-foreground">
                    Estimate:{" "}
                    <strong className="font-medium text-foreground">
                      {item.estimatedCost === null
                        ? "Not set"
                        : formatMoney(item.estimatedCost, item.estimatedCurrency)}
                    </strong>
                  </span>
                  {item.links.map((link, index) => (
                    <SourceLink key={link} url={link}>
                      Link {index + 1}
                    </SourceLink>
                  ))}
                </div>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          icon={Waypoints}
          title={hasFilters ? "No records match these filters" : "Your route starts here"}
          description={
            hasFilters
              ? "Try a broader search or clear the filters."
              : "Add a destination for the big shape of the journey, then layer in activities. Ideas remain ideas until you change their status."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={() => navigate({ to: "/itinerary", search: {} })}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => openEditor("destination")}>
                <Plus aria-hidden="true" />
                Add first destination
              </Button>
            )
          }
        />
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {data.itinerary.some((item) => item.id === form.id) ? "Edit" : "Add"} {form.kind}
            </DialogTitle>
            <DialogDescription>
              Use “Booked” only for arrangements you have actually confirmed. Estimates are
              optional.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveItem} className="space-y-5">
            <FormErrorSummary message={error} />
            <Field id="item-title" label="Title" required>
              <input
                id="item-title"
                className={inputClassName}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                maxLength={160}
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="item-date" label="Start date">
                <input
                  id="item-date"
                  type="date"
                  className={inputClassName}
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </Field>
              <Field id="item-end-date" label="End date">
                <input
                  id="item-end-date"
                  type="date"
                  className={inputClassName}
                  value={form.endDate}
                  onChange={(event) => setForm({ ...form, endDate: event.target.value })}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="item-country" label="Country">
                <input
                  id="item-country"
                  className={inputClassName}
                  value={form.country}
                  onChange={(event) => setForm({ ...form, country: event.target.value })}
                  maxLength={100}
                />
              </Field>
              <Field id="item-city" label="City / region">
                <input
                  id="item-city"
                  className={inputClassName}
                  value={form.cityRegion}
                  onChange={(event) => setForm({ ...form, cityRegion: event.target.value })}
                  maxLength={120}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="item-category" label="Category">
                <input
                  id="item-category"
                  className={inputClassName}
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                  maxLength={80}
                />
              </Field>
              <Field id="item-status" label="Status">
                <Select
                  value={form.status}
                  onValueChange={(value: ItineraryItem["status"]) =>
                    setForm({ ...form, status: value })
                  }
                >
                  <SelectTrigger id="item-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {itineraryStatuses.map((value) => (
                      <SelectItem key={value} value={value}>
                        {labelize(value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
              <Field id="item-cost" label="Estimated cost" hint="Optional">
                <input
                  id="item-cost"
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClassName}
                  value={form.estimatedCost ?? ""}
                  onChange={(event) =>
                    setForm({ ...form, estimatedCost: parseAmount(event.target.value) })
                  }
                />
              </Field>
              <Field id="item-currency" label="Currency">
                <input
                  id="item-currency"
                  className={inputClassName}
                  value={form.estimatedCurrency}
                  onChange={(event) =>
                    setForm({ ...form, estimatedCurrency: event.target.value.toUpperCase() })
                  }
                  maxLength={3}
                  pattern="[A-Za-z]{3}"
                  required
                />
              </Field>
            </div>
            <Field id="item-notes" label="Notes">
              <Textarea
                id="item-notes"
                rows={4}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                maxLength={5000}
              />
            </Field>
            <Field id="item-links" label="Reference links" hint="One per line">
              <Textarea
                id="item-links"
                rows={3}
                value={linksText}
                onChange={(event) => setLinksText(event.target.value)}
                placeholder="https://example.org/official-page"
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save {form.kind}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDelete
        name={deleting?.title ?? ""}
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onConfirm={() => {
          if (!deleting) return;
          updateData((current) => ({
            ...current,
            itinerary: current.itinerary.filter((item) => item.id !== deleting.id),
          }));
          toast.success("Itinerary record deleted");
          setDeleting(null);
        }}
      />
    </>
  );
}