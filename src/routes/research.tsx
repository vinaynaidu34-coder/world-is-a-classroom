import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpenCheck, Eye, LibraryBig, Plus, Search } from "lucide-react";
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
import { researchNoteSchema, researchStatuses, type ResearchNote } from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";
import { createId, formatDate, labelize } from "@/lib/expedition-utils";

const description =
  "Keep sourced facts separate from personal observations, with confidence and verification visible on every note.";

type Filters = { q?: string | undefined; confidence?: string | undefined };

export const Route = createFileRoute("/research")({
  validateSearch: (search: Record<string, unknown>): Filters => ({
    q: typeof search["q"] === "string" ? search["q"] : undefined,
    confidence: typeof search["confidence"] === "string" ? search["confidence"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Research Library | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Research Library | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResearchPage,
});

function localToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}
function newNote(): ResearchNote {
  return {
    id: createId(),
    sourceTitle: "",
    url: "",
    dateAccessed: localToday(),
    topic: "",
    confidence: "unverified",
    sourcedFacts: "",
    personalObservations: "",
  };
}

function ResearchPage() {
  const { data, updateData } = useExpeditionStore();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ResearchNote>(newNote);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ResearchNote | null>(null);
  const query = search.q ?? "";
  const confidence = ["all", ...researchStatuses].includes(search.confidence ?? "")
    ? search.confidence!
    : "all";
  const notes = data.research
    .filter((note) => {
      const matchesQuery =
        `${note.sourceTitle} ${note.topic} ${note.sourcedFacts} ${note.personalObservations}`
          .toLowerCase()
          .includes(query.toLowerCase());
      return matchesQuery && (confidence === "all" || note.confidence === confidence);
    })
    .sort((a, b) => b.dateAccessed.localeCompare(a.dateAccessed));

  function setFilter(key: keyof Filters, value: string) {
    navigate({ to: ".", search: (previous) => ({ ...previous, [key]: value || undefined }) });
  }
  function openEditor(note?: ResearchNote) {
    setForm(note ? { ...note } : newNote());
    setError(null);
    setEditorOpen(true);
  }
  function saveNote(event: React.FormEvent) {
    event.preventDefault();
    const result = researchNoteSchema.safeParse(form);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Check the research note.");
      return;
    }
    if (!form.sourcedFacts.trim() && !form.personalObservations.trim()) {
      setError("Add at least one sourced fact or personal observation.");
      return;
    }
    if (form.confidence !== "personal-observation" && !form.sourcedFacts.trim()) {
      setError("Add sourced facts for this confidence status, or choose Personal observation.");
      return;
    }
    if ((form.confidence === "verified" || form.confidence === "cross-checked") && !form.url) {
      setError("Add a source URL before marking this note verified or cross-checked.");
      return;
    }
    const exists = data.research.some((note) => note.id === form.id);
    updateData((current) => ({
      ...current,
      research: exists
        ? current.research.map((note) => (note.id === form.id ? result.data : note))
        : [...current.research, result.data],
    }));
    setEditorOpen(false);
    toast.success(`Research note ${exists ? "updated" : "added"}`);
  }

  return (
    <>
      <PageHeader
        eyebrow="Evidence & inquiry"
        title="Research Library"
        description={description}
        actions={
          <Button onClick={() => openEditor()}>
            <Plus aria-hidden="true" />
            Add research note
          </Button>
        }
      />
      <section
        aria-label="Research filters"
        className="mb-7 grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_230px]"
      >
        <div>
          <label
            htmlFor="research-search"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Search research
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="research-search"
              type="search"
              className={`${inputClassName} pl-9`}
              value={query}
              onChange={(event) => setFilter("q", event.target.value)}
              placeholder="Topic, source, or note"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="confidence-filter"
            className="mb-2 block text-xs font-medium text-muted-foreground"
          >
            Confidence
          </label>
          <Select
            value={confidence}
            onValueChange={(value) => setFilter("confidence", value === "all" ? "" : value)}
          >
            <SelectTrigger id="confidence-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All confidence states</SelectItem>
              {researchStatuses.map((value) => (
                <SelectItem key={value} value={value}>
                  {labelize(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      {notes.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {notes.map((note) => (
            <article
              key={note.id}
              data-testid={`research-${note.id}`}
              className="rounded-lg border border-border bg-card p-5 shadow-xs sm:p-6"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wider text-primary">
                    {note.topic}
                  </p>
                  <h2 className="mt-2 font-serif text-xl font-semibold">{note.sourceTitle}</h2>
                </div>
                <RecordActions
                  name={note.sourceTitle}
                  onEdit={() => openEditor(note)}
                  onDelete={() => setDeleting(note)}
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <StatusBadge
                  tone={
                    note.confidence === "verified" || note.confidence === "cross-checked"
                      ? "success"
                      : note.confidence === "unverified"
                        ? "warning"
                        : "accent"
                  }
                >
                  {labelize(note.confidence)}
                </StatusBadge>
                <span className="text-xs text-muted-foreground">
                  Accessed {formatDate(note.dateAccessed)}
                </span>
              </div>
              {note.sourcedFacts ? (
                <section className="mt-5 rounded-md border border-border bg-secondary/45 p-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <BookOpenCheck className="size-4 text-primary" aria-hidden="true" />
                    Sourced facts
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {note.sourcedFacts}
                  </p>
                </section>
              ) : null}
              {note.personalObservations ? (
                <section className="mt-3 rounded-md border border-accent bg-accent/20 p-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Eye className="size-4 text-primary" aria-hidden="true" />
                    Personal observations
                  </h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {note.personalObservations}
                  </p>
                </section>
              ) : null}
              <div className="mt-4 border-t border-border pt-3">
                <SourceLink url={note.url}>{note.url ? "Open original source" : ""}</SourceLink>
                {!note.url ? (
                  <span className="text-sm text-muted-foreground">No source URL added</span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={LibraryBig}
          title={
            data.research.length
              ? "No notes match these filters"
              : "Start with a question and a source"
          }
          description={
            data.research.length
              ? "Try a broader search or clear the filters."
              : "Save what a source says separately from what you noticed yourself. Confidence stays visible so uncertainty never gets hidden."
          }
          action={
            data.research.length ? (
              <Button variant="outline" onClick={() => navigate({ to: "/research", search: {} })}>
                Clear filters
              </Button>
            ) : (
              <Button onClick={() => openEditor()}>
                <Plus aria-hidden="true" />
                Add first note
              </Button>
            )
          }
        />
      )}

      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {data.research.some((note) => note.id === form.id)
                ? "Edit research note"
                : "Add research note"}
            </DialogTitle>
            <DialogDescription>
              Use sourced facts for claims from the source. Use personal observations for your own
              interpretation or experience.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveNote} className="space-y-5">
            <FormErrorSummary message={error} />
            <Field id="research-source-title" label="Source title" required>
              <input
                id="research-source-title"
                className={inputClassName}
                value={form.sourceTitle}
                onChange={(event) => setForm({ ...form, sourceTitle: event.target.value })}
                maxLength={240}
                required
              />
            </Field>
            <Field id="research-url" label="Source URL">
              <input
                id="research-url"
                type="url"
                className={inputClassName}
                value={form.url}
                onChange={(event) => setForm({ ...form, url: event.target.value })}
                placeholder="https://example.org/article"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="research-date" label="Date accessed" required>
                <input
                  id="research-date"
                  type="date"
                  className={inputClassName}
                  value={form.dateAccessed}
                  onChange={(event) => setForm({ ...form, dateAccessed: event.target.value })}
                  required
                />
              </Field>
              <Field id="research-confidence" label="Confidence / verification">
                <Select
                  value={form.confidence}
                  onValueChange={(value: ResearchNote["confidence"]) =>
                    setForm({ ...form, confidence: value })
                  }
                >
                  <SelectTrigger id="research-confidence">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {researchStatuses.map((value) => (
                      <SelectItem key={value} value={value}>
                        {labelize(value)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field id="research-topic" label="Topic" required>
              <input
                id="research-topic"
                className={inputClassName}
                value={form.topic}
                onChange={(event) => setForm({ ...form, topic: event.target.value })}
                maxLength={140}
                required
              />
            </Field>
            <Field id="research-facts" label="Sourced facts" hint="What the source says">
              <Textarea
                id="research-facts"
                rows={6}
                value={form.sourcedFacts}
                onChange={(event) => setForm({ ...form, sourcedFacts: event.target.value })}
                maxLength={12000}
              />
            </Field>
            <Field
              id="research-observations"
              label="Personal observations"
              hint="Your thoughts and experience"
            >
              <Textarea
                id="research-observations"
                rows={5}
                value={form.personalObservations}
                onChange={(event) => setForm({ ...form, personalObservations: event.target.value })}
                maxLength={12000}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save research note</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDelete
        name={deleting?.sourceTitle ?? ""}
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        onConfirm={() => {
          if (!deleting) return;
          updateData((current) => ({
            ...current,
            research: current.research.filter((note) => note.id !== deleting.id),
          }));
          toast.success("Research note deleted");
          setDeleting(null);
        }}
      />
    </>
  );
}