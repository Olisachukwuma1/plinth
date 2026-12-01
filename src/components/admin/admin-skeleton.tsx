import { AdminShell } from "./admin-shell";

const widths = ["92%", "78%", "86%", "64%", "80%"];

/** Loading state for the admin pages. Uses the same glass shell and panels as the real pages. */
export function AdminSkeleton() {
  return (
    <AdminShell title="Loading" description="Fetching the latest data.">
      <div role="status" aria-busy="true">
        <span className="gd-sr">Loading admin data</span>
        <div className="gd-metric-grid" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="gd-metric gdx-skel" />
          ))}
        </div>
        <section className="gd-panel" style={{ marginBlockStart: 12 }} aria-hidden="true">
          <div className="gdx-skel gdx-skel-line" style={{ inlineSize: "30%", blockSize: 16 }} />
          {widths.map((w, i) => (
            <div key={i} className="gdx-skel gdx-skel-line" style={{ inlineSize: w }} />
          ))}
        </section>
      </div>
    </AdminShell>
  );
}
