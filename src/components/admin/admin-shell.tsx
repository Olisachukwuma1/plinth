"use client";

import { ArrowLeft, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SITE_NAME } from "@/lib/site";
import { dashboardStyles } from "@/components/ui/glassy-dashboard-styles";

// Form controls in the dashboard's glass style, built from its own --gd-* tokens.
const formStyles = `
.gdx-form { display: grid; gap: 12px; }
.gdx-field { display: grid; gap: 5px; font-size: 11px; font-weight: 750; }
.gdx-field input[type="text"], .gdx-field input[type="number"], .gdx-field textarea {
  inline-size: 100%; border: 1px solid var(--gd-line); border-radius: 10px; background: var(--gd-inner);
  padding: 9px 10px; font-size: 12px; font-weight: 550; min-block-size: 38px;
}
.gdx-field textarea { resize: vertical; min-block-size: 76px; }
.gdx-field select { inline-size: 100%; border: 1px solid var(--gd-line); border-radius: 10px; background: var(--gd-inner); padding: 9px 10px; font-size: 12px; font-weight: 550; min-block-size: 38px; }
.gdx-field select option { color: var(--gd-ink); background: var(--gd-surface); }
.gdx-field select:focus-visible { outline: 2px solid var(--gd-focus); outline-offset: 1px; }
.gdx-field select[aria-invalid="true"] { border-color: var(--gd-coral); }
.gdx-field input:focus-visible, .gdx-field textarea:focus-visible { outline: 2px solid var(--gd-focus); outline-offset: 1px; }
.gdx-field input[aria-invalid="true"], .gdx-field textarea[aria-invalid="true"] { border-color: var(--gd-coral); }
.gdx-hint { color: var(--gd-muted); font-size: 10px; font-weight: 550; }
.gdx-error { color: var(--gd-coral); font-size: 11px; font-weight: 700; }
.gdx-units { display: flex; flex-wrap: wrap; gap: 6px; }
.gdx-unit { position: relative; }
.gdx-unit input { position: absolute; opacity: 0; inset: 0; }
.gdx-unit span { display: inline-flex; align-items: center; min-block-size: 36px; padding: 0 14px; border: 1px solid var(--gd-line); border-radius: 999px; background: var(--gd-inner); font-size: 12px; font-weight: 750; cursor: pointer; }
.gdx-unit input:checked + span { background: var(--gd-primary); color: var(--gd-primary-ink); border-color: transparent; }
.gdx-unit input:focus-visible + span { outline: 2px solid var(--gd-focus); outline-offset: 2px; }
.gdx-field legend { padding: 0; margin-block-end: 5px; }
.gdx-field input[type="date"] { inline-size: 100%; border: 1px solid var(--gd-line); border-radius: 10px; background: var(--gd-inner); padding: 9px 10px; font-size: 12px; font-weight: 550; min-block-size: 38px; }
.gdx-field input[type="date"][aria-invalid="true"] { border-color: var(--gd-coral); }
.gdx-skel { background: var(--gd-inner); animation: gdx-pulse 1.4s ease-in-out infinite; }
.gdx-skel-line { block-size: 12px; border-radius: 6px; margin-block: 14px; }
@keyframes gdx-pulse { 50% { opacity: .5; } }
@media (prefers-reduced-motion: reduce) { .gdx-skel { animation: none; } }
.gdx-thumbs { display: flex; flex-wrap: wrap; gap: 8px; }
.gdx-thumb { position: relative; inline-size: 76px; block-size: 76px; border-radius: 12px; overflow: hidden; border: 1px solid var(--gd-line); background: var(--gd-inner); }
.gdx-thumb img { inline-size: 100%; block-size: 100%; object-fit: cover; display: block; }
.gdx-thumb[data-state="uploading"] img { opacity: .5; }
.gdx-thumb[data-state="error"] { border-color: var(--gd-coral); }
.gdx-thumb button { position: absolute; inset: 3px 3px auto auto; inline-size: 22px; block-size: 22px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 999px; background: var(--gd-raised); }
.gdx-thumb button svg { width: 12px; height: 12px; }
.gdx-thumb-note { position: absolute; inset: auto 0 0 0; padding: 2px; font-size: 9px; text-align: center; background: var(--gd-raised); }
.gdx-add { display: grid; place-items: center; align-content: center; gap: 2px; inline-size: 76px; block-size: 76px; border: 1px dashed var(--gd-line); border-radius: 12px; font-size: 10px; font-weight: 750; cursor: pointer; }
.gdx-add svg { width: 18px; height: 18px; }
.gdx-add:hover { background: var(--gd-raised); }
.gdx-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.gdx-check { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; }
.gdx-actions { display: flex; justify-content: flex-end; gap: 7px; margin-block-start: 4px; }
.gdx-wide { max-inline-size: min(calc(100% - 26px), 640px); }
.gdx-row-actions { display: flex; gap: 6px; justify-content: flex-end; }
.gdx-row-actions .gd-secondary { min-block-size: 32px; padding: 4px 10px; }
.gdx-name { font-weight: 750; }
.gdx-sub { display: block; color: var(--gd-muted); font-size: 10px; font-weight: 550; }
@media (max-width: 560px) { .gdx-grid { grid-template-columns: minmax(0, 1fr); } }
`;

export function AdminShell({ title, description, actions, readOnly = false, children }: {
  title: string;
  description: string;
  actions?: ReactNode;
  readOnly?: boolean;
  children: ReactNode;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const theme = mounted && resolvedTheme === "dark" ? "dark" : "light";

  return <div className="gd-app" data-theme={theme} style={{ "--gd-panel-frost": "12px" } as CSSProperties}>
    <style>{dashboardStyles}</style>
    <style>{formStyles}</style>
    {/* eslint-disable-next-line @next/next/no-img-element -- fixed full-bleed decorative background from /public */}
    <img className="gd-background" src="/images/admin-bg.svg" alt="" aria-hidden="true" />
    <div className="gd-surround">
      <header className="gd-top">
        <div className="gd-brand"><span className="gd-logo" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none"><path d="m5 22 7.4-16h3.2L23 22h-4l-5-11.4L9 22H5Z" fill="currentColor"/><path d="M10 18h8l1.4 3h-10.8l1.4-3Z" fill="currentColor"/></svg></span>
          <div><strong>{`${SITE_NAME} Admin`}</strong><small>Listings</small></div></div>
        <div />
        <div className="gd-top-actions">
          <Link href="/admin" className="gd-icon-button" aria-label="Back to dashboard" title="Back to dashboard"><ArrowLeft aria-hidden="true" /></Link>
          <button type="button" className="gd-icon-button" aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
          </button>
        </div>
      </header>
      <div className="gd-stage-wrap">
        <main className="gd-stage">
          <div className="gd-stage-scroll">
            <header className="gd-view-head">
              <div><h1>{title}</h1><p>{description}</p></div>
              <div className="gd-view-actions">{actions}</div>
            </header>
            {readOnly && <p className="gd-readonly" role="status">Read-only demo account: you can look around, but changes are disabled.</p>}
            {children}
          </div>
        </main>
      </div>
    </div>
  </div>;
}

/** Native <dialog> styled with the dashboard's dialog classes. */
export function AdminDialog({ title, wide, onClose, children }: {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog className={wide ? "gd-dialog gdx-wide" : "gd-dialog"} ref={ref} aria-labelledby={label} onClose={onClose}
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <section className="gd-dialog-inner">
      <header><h2 id={label}>{title}</h2></header>
      {children}
    </section>
  </dialog>;
}
