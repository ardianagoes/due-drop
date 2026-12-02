"use client";

import { useId, useState, type FormEvent } from "react";

export type CalendarImportRequest = { url: string; source: "Canvas" | "Gradescope"; includePastDue?: true };

export default function CalendarImportSettings({ disabled, importing, message, onImport }: {
  disabled: boolean;
  importing: boolean;
  message: string;
  onImport: (request: CalendarImportRequest) => Promise<boolean>;
}) {
  const [source, setSource] = useState<CalendarImportRequest["source"]>("Canvas");
  const help = useId();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const request: CalendarImportRequest = { url: String(data.get("feed")), source };
    if (source === "Canvas" && data.has("includePastDue")) request.includePastDue = true;
    if (await onImport(request)) form.reset();
  }

  return <section className="settings-section">
    <h3>Calendar imports</h3>
    <p className="mb-5">Connect a private Canvas or Gradescope ICS feed. New Canvas assignments start today by default.</p>
    <form onSubmit={submit} onReset={() => setSource("Canvas")} className="space-y-4 text-sm text-slate-300">
      <label className="block">Source
        <select name="source" className="control mt-1.5" value={source}
          onChange={event => setSource(event.currentTarget.value === "Gradescope" ? "Gradescope" : "Canvas")}>
          <option>Canvas</option><option>Gradescope</option>
        </select>
      </label>
      <label className="block">Private calendar feed URL
        <input name="feed" className="control mt-1.5" type="text" required maxLength={4096}
          placeholder="https://…/calendar.ics" autoComplete="off" spellCheck={false} />
      </label>
      {source === "Canvas" && <div>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="includePastDue" aria-describedby={help} />
          Include past-due assignments
        </label>
        <p id={help} className="mt-1 text-xs text-slate-400">
          Adds missing assignments from this feed and leaves saved assignments unchanged. A past deadline does not confirm whether you submitted.
        </p>
      </div>}
      <button className="button-primary" type="submit" disabled={disabled}>{importing ? "Importing…" : "Import feed"}</button>
      {message && <p role="status" className="text-sm leading-relaxed text-slate-300">{message}</p>}
    </form>
    <p className="mt-4">Gradescope needs an ICS feed from your institution or an exporter. A course page URL will not work. Feed URLs remain private and are cleared after a successful import.</p>
  </section>;
}
