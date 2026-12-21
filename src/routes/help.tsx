import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, HardDrive, Laptop, LifeBuoy, ShieldAlert } from "lucide-react";

import { PageHeader, SectionHeading } from "@/components/shared";
import { Button } from "@/components/ui/button";

const description =
  "Run and host the static app, protect local data with JSON backups, and understand Batch 1 limitations.";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & Data Guide | World Is a Classroom" },
      { name: "description", content: description },
      { property: "og:title", content: "Help & Data Guide | World Is a Classroom" },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HelpPage,
});

function HelpPage() {
  return (
    <>
      <PageHeader
        eyebrow="Field manual"
        title="Help & data guide"
        description={description}
        actions={
          <Button asChild variant="outline">
            <Link to="/">
              <ArrowLeft aria-hidden="true" />
              Back to overview
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
          <HardDrive className="size-6 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl font-semibold">How data is stored</h2>
          <div className="mt-3 space-y-3 text-sm leading-6 text-muted-foreground">
            <p>
              Your entries are stored in this browser’s localStorage under this device and browser
              profile. They are not sent to a server and do not follow you to another browser.
            </p>
            <p>
              Private browsing, clearing site data, browser storage limits, or device loss can
              remove records. Export after meaningful editing sessions and keep more than one
              backup.
            </p>
            <p>
              Journal image URLs are stored as links only. The images themselves are not downloaded,
              copied, uploaded, or included in a backup.
            </p>
          </div>
        </section>
        <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
          <Download className="size-6 text-primary" aria-hidden="true" />
          <h2 className="mt-4 font-serif text-xl font-semibold">Back up or move devices</h2>
          <ol className="mt-3 list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
            <li>
              Open{" "}
              <Link to="/settings" className="font-medium text-primary hover:underline">
                Settings
              </Link>{" "}
              and choose “Download JSON backup.”
            </li>
            <li>
              Store the file somewhere you trust. It contains your notebook content and is not
              encrypted by the app.
            </li>
            <li>
              On another browser, open Settings, choose the JSON file, review the replacement
              warning, and confirm.
            </li>
          </ol>
        </section>
      </div>

      <section className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
        <SectionHeading
          title="Run locally"
          description="Requires a current Node.js or Bun runtime and a package manager. All dependencies are open-source JavaScript packages."
        />
        <div className="overflow-x-auto rounded-md bg-secondary p-4 font-mono text-sm text-foreground">
          <pre>{`bun install\nbun run dev\n\n# Production static build\nbun run build\nbun run test`}</pre>
        </div>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          The production static site is emitted to{" "}
          <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">dist/client</code>.
          There are no API keys, environment secrets, database migrations, or server functions to
          configure.
        </p>
      </section>

      <section className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
        <SectionHeading
          title="Deploy on a free static host"
          description="For example, publish the dist/client directory on a static host’s free tier. No paid add-on or server runtime is required."
        />
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-muted-foreground">
          <li>
            Run{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">
              bun run build
            </code>
            .
          </li>
          <li>
            Publish{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">dist/client</code>{" "}
            as the site’s public directory.
          </li>
          <li>
            Configure single-page-app fallback so unknown paths serve{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">/index.html</code>.
            A <code className="rounded bg-secondary px-1.5 py-0.5 text-foreground">_redirects</code>{" "}
            rule is included for hosts that support it, such as Netlify’s free static hosting.
          </li>
          <li>
            After deploying, create a test record, refresh, and export a backup. Local data is
            specific to the exact site origin.
          </li>
        </ol>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          Free-tier terms and limits belong to the host you choose and can change. Batch 1 itself
          enables no hosting plan or billing.
        </p>
      </section>

      <section className="mt-8 rounded-lg border border-warning/35 bg-warning/5 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-1 size-5 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <h2 className="font-serif text-xl font-semibold">Known Batch 1 limitations</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
              <li>
                No cross-device sync, accounts, collaboration, cloud backup, or automatic recovery.
              </li>
              <li>
                No image upload, attached-file storage, offline installation, or guaranteed offline
                first load.
              </li>
              <li>
                No live maps, geocoding, directions, currency conversion, booking integration, or
                automatic UNESCO verification.
              </li>
              <li>
                Different currency totals stay separate. Journal images require their external URLs
                to remain available.
              </li>
              <li>
                Browser localStorage is suitable for a personal notebook, not sensitive identity,
                payment, or health information.
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
        <SectionHeading
          title="Future batches — planned, not connected"
          description="These capabilities are deliberately absent rather than represented by fake controls or demo integrations."
        />
        <div className="grid gap-4 text-sm leading-6 text-muted-foreground sm:grid-cols-2">
          <p>
            <strong className="block text-foreground">Maps & logistics</strong>Interactive atlas,
            verified routes, transport details, and geocoding require an approved free design.
          </p>
          <p>
            <strong className="block text-foreground">Sync & media</strong>Accounts, device sync,
            collaboration, and media uploads require an explicitly approved free backend.
          </p>
          <p>
            <strong className="block text-foreground">Live reference data</strong>Official UNESCO
            imports and verification checks need a confirmed source and update policy.
          </p>
          <p>
            <strong className="block text-foreground">Travel utilities</strong>Currency rates,
            booking references, packing tools, and richer offline support are not built in Batch 1.
          </p>
        </div>
      </section>
      <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
        <LifeBuoy className="size-4" aria-hidden="true" />
        <Laptop className="size-4" aria-hidden="true" />
        Best next step: add one real destination, then export your first backup.
      </p>
    </>
  );
}