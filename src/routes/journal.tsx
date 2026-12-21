import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ImageOff, MapPin, NotebookPen, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import {
  ConfirmDelete,
  EmptyState,
  Field,
  FormErrorSummary,
  PageHeader,
  RecordActions,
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
import { Textarea } from "@/components/ui/textarea";
import { journalEntrySchema, type JournalEntry } from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";
import { createId, formatDate, parseTags } from "@/lib/expedition-utils";

const description =
  "Capture daily observations, questions, and lessons. Entries and image links stay in this browser; there is no cloud upload.";

type Filters = { q?: string | undefined };

export const Route = createFileRoute("/journal")({
  validateSearch: (search: Record<string, unknown>): Filters => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Journal | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Expedition Journal | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JournalPage,
});

function localToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function newEntry(): JournalEntry {
  return {
    id: createId(),
    date: localToday(),
    title: "",
    location: "",
    tags: [],
    text: "",
    imageUrl: "",
  };
}

function JournalImage({ src, title }: { src: string; title: string }) {
  const [failed, setFailed] = useState(false);
  if (failed)
    return (
      <div className="mb-4 flex items-center gap-2 rounded-md bg-secondary px-3 py-2 text-xs text-muted-foreground">
        <ImageOff className="size-4" aria-hidden="true" />
        This image URL could not be loaded. The journal text is still safe locally.
      </div>
    );
  return (
    <img
      key={src}
      src={src}
      alt={`Photograph attached to “${title}”`}
      className="mb-4 max-h-80 w-full rounded-md border border-border object-cover"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function JournalPage() {
  const { data, updateData } = useExpeditionStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<JournalEntry>(newEntry);
  const [tagsText, setTagsText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<JournalEntry | null>(null);
  const query = search.q ?? "";
  const entries = data.journal
    .filter((entry) =>
      `${entry.title} ${entry.location} ${entry.text} ${entry.tags.join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  function openEditor(entry?: JournalEntry) {
    const next = entry ? { ...entry, tags: [...entry.tags] } : newEntry();
    setForm(next);
    setTagsText(next.tags.join(", "));
    setError(null);
    setEditorOpen(true);
  }
  function saveEntry(event: React.FormEvent) {
    event.preventDefault();
    const result = journalEntrySchema.safeParse({ ...form, tags: parseTags(tagsText) });
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the journal entry.");
      return;
    }
    const exists = data.journal.some((entry) => entry.id === form.id);
    updateData((current) => ({
      ...current,
      journal: exists
        ? current.journal.map((entry) => (entry.id === form.id ? result.data : entry))
        : [...current.journal, result.data],
    }));
    setEditorOpen(false);
    toast.success(`Journal entry ${exists ? "updated" : "added"}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Field notes"
        title="Journal"
        description={description}
        actions={
          <Button onClick={() => openEditor()}>
            <Plus aria-hidden="true" />
            New entry
          </Button>
        }
      />
      {data.journal.length ? (
        <div className="mb-6 max-w-xl">
          <label
            htmlFor="journal-search"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Search journal
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="journal-search"
              type="search"
              className={`${inputClassName} pl-9`}
              value={query}
              onChange={(event) =>
                navigate({
                  to: ".",
                  search: (previous) => ({ ...previous, q: event.target.value || undefined }),
                })
              }
              placeholder="Search words, places, or tags"
            />
          </div>
        </div>
      ) : null}
      {entries.length ? (
        <div className="columns-1 gap-5 lg:columns-2">
          {entries.map((entry) => (
            <article
              key={entry.id}
              data-testid={`journal-${entry.id}`}
              className="mb-5 break-inside-avoid rounded-lg border border-border bg-card p-5 shadow-xs sm:p-6"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <time
                    dateTime={entry.date}
                    className="text-xs font-medium uppercase tracking-wider text-primary"
                  >
                    {formatDate(entry.date)}
                  </time>
                  <h2 className="mt-2 font-serif text-2xl font-semibold">{entry.title}</h2>
                </div>
                <RecordActions
                  name={entry.title}
                  onEdit={() => openEditor(entry)}
                  onDelete={() => setDeleting(entry)}
                />
              </div>
              {entry.location ? (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {entry.location}
                </p>
              ) : null}
              {entry.tags.length ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {entry.tags.map((tag) => (
                    <StatusBadge key={tag}>{tag}</StatusBadge>
                  ))}
                </div>
              ) : null}
              <p className="mt-5 whitespace-pre-wrap font-serif text-base leading-7 text-foreground/90">
                {entry.text}
              </p>
              {entry.imageUrl ? (
                <div className="mt-5">
                  <JournalImage key={entry.imageUrl} src={entry.imageUrl} title={entry.title} />
                  <p className="text-xs text-muted-foreground">
                    External image linked by you; not uploaded or backed up by this app.
                  </p>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={NotebookPen}
          title={query ? "No entries match your search" : "A blank page, ready for the road"}
          description={
            query
              ? "Try another word or clear the search."
              : "Write about a place, a conversation, a question, or something you do not want to forget."
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => navigate({ to: "/journal", search: {} })}>
                Clear search
              </Button>
            ) : (
              <Button onClick={() => openEditor()}>
                <Plus aria-hidden="true" />
                Write first entry
              </Button>
            )
          }
        />
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {data.journal.some((entry) => entry.id === form.id)
                ? "Edit journal entry"
                : "New journal entry"}
            </DialogTitle>
            <DialogDescription>
              Your writing is saved only in this browser. Image URLs remain external links, not
              uploads.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEntry} className="space-y-5">
            <FormErrorSummary message={error} />
            <Field id="journal-title" label="Entry title" required>
              <input
                id="journal-title"
                className={inputClassName}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                maxLength={180}
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="journal-date" label="Date" required>
                <input
                  id="journal-date"
                  type="date"
                  className={inputClassName}
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                  required
                />
              </Field>
              <Field id="journal-location" label="Location">
                <input
                  id="journal-location"
                  className={inputClassName}
                  value={form.location}
                  onChange={(event) => setForm({ ...form, location: event.target.value })}
                  maxLength={180}
                />
              </Field>
            </div>
            <Field id="journal-tags" label="Tags" hint="Comma-separated">
              <input
                id="journal-tags"
                className={inputClassName}
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
                placeholder="food, craft, questions"
              />
            </Field>
            <Field id="journal-text" label="Entry" required>
              <Textarea
                id="journal-text"
                rows={9}
                className="font-serif text-base leading-7"
                value={form.text}
                onChange={(event) => setForm({ ...form, text: event.target.value })}
                maxLength={20000}
                required
              />
            </Field>
            <Field id="journal-image" label="Optional image URL" hint="http:// or https://">
              <input
                id="journal-image"
                type="url"
                className={inputClassName}
                value={form.imageUrl}
                onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
                placeholder="https://example.org/photo.jpg"
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save entry</Button>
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
            journal: current.journal.filter((entry) => entry.id !== deleting.id),
          }));
          toast.success("Journal entry deleted");
          setDeleting(null);
        }}
      />
    </>
  );
}