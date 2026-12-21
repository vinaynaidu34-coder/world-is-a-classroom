import { useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Database,
  Download,
  FileJson,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { FormErrorSummary, PageHeader, SectionHeading } from "@/components/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { createExportEnvelope, parseExport, type AppData } from "@/lib/expedition-schema";
import { useExpeditionStore } from "@/lib/expedition-store";

const description =
  "Back up, restore, or reset your local notebook. No account, cloud database, or remote storage is connected.";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings & Backup | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Settings & Backup | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data, hydrated, storageError, replaceData, resetData } = useExpeditionStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [importName, setImportName] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const counts = [
    ["Itinerary records", data.itinerary.length],
    ["Places & experiences", data.places.length],
    ["Journal entries", data.journal.length],
    ["Ledger records", data.transactions.length],
    ["Research notes", data.research.length],
  ] as const;

  function exportData() {
    const envelope = createExportEnvelope(data);
    const blob = new Blob([`${JSON.stringify(envelope, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `world-is-a-classroom-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    toast.success("Backup downloaded", {
      description: "Keep this JSON file somewhere safe. It contains every local record.",
    });
  }

  async function readImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportError(null);
    if (file.size > 20 * 1024 * 1024) {
      setImportError("This file is larger than 20 MB. Choose a JSON backup exported by this app.");
      return;
    }
    try {
      const parsed = parseExport(await file.text());
      setPendingImport(parsed);
      setImportName(file.name);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "The backup could not be read.");
    }
  }

  function confirmImport() {
    if (!pendingImport) return;
    replaceData(pendingImport);
    toast.success("Backup restored", {
      description: "All notebook sections were replaced with the imported data.",
    });
    setPendingImport(null);
    setImportName("");
  }

  return (
    <>
      <PageHeader eyebrow="Your data, your device" title="Settings" description={description} />
      <div
        role="note"
        className="mb-8 flex gap-3 rounded-lg border border-primary/25 bg-primary/5 p-5"
      >
        <HardDrive className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h2 className="font-semibold">
            Local-only storage — data stays in this browser unless exported
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Records are saved in browser localStorage on this device and browser profile. They are
            not synced, uploaded, or visible on another device. Clearing browser data can erase
            them, so export regular backups.
          </p>
        </div>
      </div>
      {!hydrated ? (
        <p role="status" className="mb-5 text-sm text-muted-foreground">
          Reading your local notebook…
        </p>
      ) : null}
      {storageError ? (
        <div className="mb-5">
          <FormErrorSummary message={storageError} />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
          <FileJson className="size-6 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl font-semibold">Export a complete backup</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Download one human-readable JSON file containing expedition settings, itinerary, places,
            journal, budget, and research.
          </p>
          <Button className="mt-5" onClick={exportData} disabled={!hydrated}>
            <Download aria-hidden="true" />
            Download JSON backup
          </Button>
        </section>
        <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
          <Upload className="size-6 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl font-semibold">Import a prior export</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Choose a World Is a Classroom JSON backup. You will review a confirmation before it
            replaces every current record.
          </p>
          <input
            ref={fileInput}
            id="backup-file"
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={readImport}
            aria-label="Choose JSON backup file"
          />
          <Button
            className="mt-5"
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={!hydrated}
          >
            <Upload aria-hidden="true" />
            Choose JSON backup
          </Button>
          {importError ? (
            <div className="mt-4">
              <FormErrorSummary message={importError} />
            </div>
          ) : null}
        </section>
      </div>

      <section className="mt-8">
        <SectionHeading
          title="Notebook contents"
          description="A quick check before you back up or move browsers."
        />
        <dl className="grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-card sm:grid-cols-5">
          {counts.map(([label, count]) => (
            <div
              key={label}
              className="border-b border-r border-border p-4 last:border-r-0 sm:border-b-0"
            >
              <dt className="text-xs leading-5 text-muted-foreground">{label}</dt>
              <dd className="mt-2 font-serif text-2xl font-semibold">{count}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
        <SectionHeading title="How data is stored" />
        <ol className="grid gap-5 text-sm leading-6 text-muted-foreground md:grid-cols-3">
          <li>
            <strong className="mb-1 block text-foreground">1. Saved locally</strong>Every valid edit
            is written to localStorage in this browser. No network request is needed to save it.
          </li>
          <li>
            <strong className="mb-1 block text-foreground">2. Exported by you</strong>A JSON backup
            is the only way Batch 1 moves data to another browser or device.
          </li>
          <li>
            <strong className="mb-1 block text-foreground">3. Restored with confirmation</strong>
            Import validates the file and replaces current data only after you approve. Export first
            if unsure.
          </li>
        </ol>
        <Button asChild variant="link" className="mt-4 px-0">
          <Link to="/help">Read the full data and hosting guide</Link>
        </Button>
      </section>

      <section className="mt-8 rounded-lg border border-destructive/30 bg-destructive/5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <RotateCcw className="mt-1 size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div>
            <h2 className="font-serif text-xl font-semibold">Reset local data</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Remove every record and restore blank expedition settings in this browser. This cannot
              be undone without an exported backup.
            </p>
            <Button variant="destructive" className="mt-4" onClick={() => setResetOpen(true)}>
              <RotateCcw aria-hidden="true" />
              Reset all local data
            </Button>
          </div>
        </div>
      </section>
      <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4" aria-hidden="true" />
        No database, authentication, cloud storage, analytics account, or paid service is enabled in
        Batch 1.
      </div>

      <AlertDialog
        open={Boolean(pendingImport)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingImport(null);
            setImportName("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace this notebook with “{importName}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The import is valid. Confirming replaces all current expedition details and every
              itinerary, place, journal, budget, and research record in this browser.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel import</AlertDialogCancel>
            <AlertDialogAction onClick={confirmImport}>Replace all local data</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset the entire local notebook?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes all records from this browser. Download a JSON backup first
              if you may need them later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my notebook</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                resetData();
                setResetOpen(false);
              }}
            >
              Yes, reset everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}