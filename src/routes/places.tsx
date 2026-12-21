import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Landmark, MapPinned, Plus, Search, ShieldCheck } from "lucide-react";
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
  placeSchema,
  placeTypes,
  verificationStatuses,
  type Place,
  type PlaceType,
} from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";
import { createId, labelize } from "@/lib/expedition-utils";

const description =
  "A source-aware catalogue of heritage sites, creative food cities, festivals, cultural experiences, outdoor adventures, and diving.";

type Filters = {
  q?: string | undefined;
  type?: string | undefined;
  verification?: string | undefined;
};

const placeTypeLabels: Record<PlaceType, string> = {
  "unesco-world-heritage": "UNESCO World Heritage",
  "unesco-creative-gastronomy": "UNESCO Creative City of Gastronomy",
  festival: "Festival",
  "cultural-experience": "Cultural experience",
  "outdoor-adventure": "Outdoor / adventure",
  diving: "Diving",
};

export const Route = createFileRoute("/places")({
  validateSearch: (search: Record<string, unknown>): Filters => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    type: typeof search["type"] === "string" ? search["type"] : undefined,
    verification: typeof search["verification"] === "string" ? search["verification"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Places & Experiences | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Places & Experiences | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlacesPage,
});

function newPlace(type: PlaceType = "unesco-world-heritage"): Place {
  return {
    id: createId(),
    type,
    name: "",
    country: "",
    cityRegion: "",
    sourceName: "",
    sourceUrl: "",
    verification: "unverified",
    notes: "",
  };
}

function PlacesPage() {
  const { data, updateData } = useExpeditionStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<Place>(newPlace);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Place | null>(null);
  const query = search.q ?? "";
  const type = ["all", ...placeTypes].includes(search.type ?? "") ? search.type! : "all";
  const verification = ["all", ...verificationStatuses].includes(search.verification ?? "")
    ? search.verification!
    : "all";
  const filtered = data.places
    .filter((place) => {
      const haystack =
        `${place.name} ${place.country} ${place.cityRegion} ${place.notes}`.toLowerCase();
      return (
        (!query || haystack.includes(query.toLowerCase())) &&
        (type === "all" || place.type === type) &&
        (verification === "all" || place.verification === verification)
      );
    })
    .sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));

  function setFilter(key: keyof Filters, value: string) {
    navigate({ to: ".", search: (previous) => ({ ...previous, [key]: value || undefined }) });
  }
  function openEditor(place?: Place) {
    setForm(place ? { ...place } : newPlace());
    setError(null);
    setEditorOpen(true);
  }
  function savePlace(event: React.FormEvent) {
    event.preventDefault();
    const result = placeSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the place details.");
      return;
    }
    const isUnesco =
      form.type === "unesco-world-heritage" || form.type === "unesco-creative-gastronomy";
    if (isUnesco && form.verification === "verified" && !form.sourceUrl) {
      setError("Add the official source URL before marking a UNESCO designation verified.");
      return;
    }
    if (isUnesco && form.verification === "not-applicable") {
      setError("Choose verified or unverified for a UNESCO record.");
      return;
    }
    const exists = data.places.some((place) => place.id === form.id);
    updateData((current) => ({
      ...current,
      places: exists
        ? current.places.map((place) => (place.id === form.id ? result.data : place))
        : [...current.places, result.data],
    }));
    setEditorOpen(false);
    toast.success(`Place ${exists ? "updated" : "added"}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Learning atlas"
        title="Places & Experiences"
        description={description}
        actions={
          <Button onClick={() => openEditor()}>
            <Plus aria-hidden="true" />
            Add place or experience
          </Button>
        }
      />
      <aside className="mb-7 flex gap-3 rounded-lg border border-accent bg-accent/25 p-4 text-sm leading-6 text-foreground">
        <ShieldCheck className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <strong>Provenance matters.</strong> “Verified” is your own research status, not a
          certification by this app. For UNESCO records, check the official listing and keep its
          source URL with the record.
        </p>
      </aside>

      <section
        aria-label="Place filters"
        className="mb-7 grid gap-3 rounded-lg border border-border bg-card p-4 lg:grid-cols-[minmax(0,1fr)_260px_190px]"
      >
        <div>
          <label
            htmlFor="place-search"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Search places
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="place-search"
              type="search"
              className={`${inputClassName} pl-9`}
              placeholder="Name, place, or note"
              value={query}
              onChange={(event) => setFilter("q", event.target.value)}
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="type-filter"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Experience type
          </label>
          <Select
            value={type}
            onValueChange={(value) => setFilter("type", value === "all" ? "" : value)}
          >
            <SelectTrigger id="type-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All experience types</SelectItem>
              {placeTypes.map((value) => (
                <SelectItem key={value} value={value}>
                  {placeTypeLabels[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label
            htmlFor="verification-filter"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Verification
          </label>
          <Select
            value={verification}
            onValueChange={(value) => setFilter("verification", value === "all" ? "" : value)}
          >
            <SelectTrigger id="verification-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All verification states</SelectItem>
              {verificationStatuses.map((value) => (
                <SelectItem key={value} value={value}>
                  {labelize(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((place) => {
            const isUnesco =
              place.type === "unesco-world-heritage" || place.type === "unesco-creative-gastronomy";
            return (
              <article
                key={place.id}
                data-testid={`place-${place.id}`}
                className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-xs"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-secondary text-primary">
                      {isUnesco ? (
                        <Landmark className="size-5" aria-hidden="true" />
                      ) : (
                        <MapPinned className="size-5" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {placeTypeLabels[place.type]}
                    </p>
                    <h2 className="mt-1 font-serif text-xl font-semibold">{place.name}</h2>
                  </div>
                  <RecordActions
                    name={place.name}
                    onEdit={() => openEditor(place)}
                    onDelete={() => setDeleting(place)}
                  />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {[place.cityRegion, place.country].filter(Boolean).join(", ") ||
                    "Location not added"}
                </p>
                <div className="mt-4">
                  <StatusBadge
                    tone={
                      place.verification === "verified"
                        ? "success"
                        : place.verification === "unverified"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {labelize(place.verification)}
                  </StatusBadge>
                </div>
                {place.notes ? (
                  <p className="mt-4 flex-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {place.notes}
                  </p>
                ) : (
                  <div className="flex-1" />
                )}
                <div className="mt-5 border-t border-border pt-3">
                  <p className="mb-2 text-xs text-muted-foreground">
                    Source: {place.sourceName || "Not named"}
                  </p>
                  <SourceLink url={place.sourceUrl}>
                    {place.sourceUrl ? "View provenance" : ""}
                  </SourceLink>
                  {!place.sourceUrl ? (
                    <span className="text-sm text-muted-foreground">No source URL added</span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={MapPinned}
          title={data.places.length ? "No places match these filters" : "Build your learning atlas"}
          description={
            data.places.length
              ? "Clear or broaden the filters to see more records."
              : "Add heritage sites, food cities, festivals, cultural experiences, adventures, and dives—with sources where designations need checking."
          }
          action={
            data.places.length ? (
              <Button variant="outline" onClick={() => navigate({ to: "/places", search: {} })}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => openEditor()}>
                <Plus aria-hidden="true" />
                Add first place
              </Button>
            )
          }
        />
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {data.places.some((place) => place.id === form.id) ? "Edit" : "Add"} place or
              experience
            </DialogTitle>
            <DialogDescription>
              Keep provenance beside each record. Unverified is the safe default for every new
              entry.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={savePlace} className="space-y-5">
            <FormErrorSummary message={error} />
            <Field id="place-name" label="Name" required>
              <input
                id="place-name"
                className={inputClassName}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                maxLength={180}
                required
              />
            </Field>
            <Field id="place-type" label="Experience type">
              <Select
                value={form.type}
                onValueChange={(value: PlaceType) => setForm({ ...form, type: value })}
              >
                <SelectTrigger id="place-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {placeTypes.map((value) => (
                    <SelectItem key={value} value={value}>
                      {placeTypeLabels[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="place-country" label="Country">
                <input
                  id="place-country"
                  className={inputClassName}
                  value={form.country}
                  onChange={(event) => setForm({ ...form, country: event.target.value })}
                  maxLength={100}
                />
              </Field>
              <Field id="place-city" label="City / region">
                <input
                  id="place-city"
                  className={inputClassName}
                  value={form.cityRegion}
                  onChange={(event) => setForm({ ...form, cityRegion: event.target.value })}
                  maxLength={120}
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="place-source-name" label="Source name">
                <input
                  id="place-source-name"
                  className={inputClassName}
                  value={form.sourceName}
                  onChange={(event) => setForm({ ...form, sourceName: event.target.value })}
                  placeholder="e.g. Official UNESCO listing"
                  maxLength={180}
                />
              </Field>
              <Field id="place-verification" label="Verification status">
                <Select
                  value={form.verification}
                  onValueChange={(value: Place["verification"]) =>
                    setForm({ ...form, verification: value })
                  }
                >
                  <SelectTrigger id="place-verification">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {verificationStatuses.map((value) => (
                      <SelectItem key={value} value={value}>
                        {labelize(value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field
              id="place-source-url"
              label="Provenance / source URL"
              hint="Required for verified UNESCO records"
            >
              <input
                id="place-source-url"
                type="url"
                className={inputClassName}
                value={form.sourceUrl}
                onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
                placeholder="https://whc.unesco.org/..."
              />
            </Field>
            <Field id="place-notes" label="Notes">
              <Textarea
                id="place-notes"
                rows={5}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                maxLength={5000}
                placeholder="Why it matters, what to check, and what you hope to learn."
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save place</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDelete
        name={deleting?.name ?? ""}
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onConfirm={() => {
          if (!deleting) return;
          updateData((current) => ({
            ...current,
            places: current.places.filter((place) => place.id !== deleting.id),
          }));
          toast.success("Place deleted");
          setDeleting(null);
        }}
      />
    </>
  );
}