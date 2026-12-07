"use client";

import { useState } from "react";
import { DndContext, useDraggable, useDroppable, type DragEndEvent } from "@dnd-kit/core";
import { archiveJob, deleteJob, importJobsCsv, saveJob, updateJob } from "@/app/workspace/actions";
import { statuses } from "@/lib/job-tools";
import { TaskForm } from "./task-form";

type JobEntry = {
  id: string;
  title: string;
  company: string;
  url: string;
  description: string;
  status: string;
  resumeId: string | null;
  followUp: string | null;
  archived: boolean;
  notes: string;
  createdAt: string;
};

type ResumeOption = { id: string; title: string };

export function TrackerBoard({
  initialJobs,
  resumes,
}: {
  initialJobs: JobEntry[];
  resumes: ResumeOption[];
}) {
  const [view, setView] = useState<"list" | "kanban">("list");
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "company" | "followup">("newest");
  const [dragMsg, setDragMsg] = useState("");

  const filtered = initialJobs
    .filter((j) => (showArchived ? true : !j.archived))
    .filter((j) => (stageFilter === "ALL" ? true : j.status === stageFilter))
    .filter((j) => {
      const q = query.trim().toLowerCase();
      return !q || `${j.title} ${j.company} ${j.notes}`.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === "company") return a.company.localeCompare(b.company);
      if (sortBy === "followup") return (a.followUp || "9999").localeCompare(b.followUp || "9999");
      return b.createdAt.localeCompare(a.createdAt);
    });

  async function onDragEnd(event: DragEndEvent) {
    const jobId = String(event.active.id);
    const nextStage = event.over?.id ? String(event.over.id) : null;
    if (!nextStage || !(statuses as readonly string[]).includes(nextStage)) return;
    const job = initialJobs.find((j) => j.id === jobId);
    if (!job || job.status === nextStage) return;

    const form = new FormData();
    form.set("id", job.id);
    form.set("status", nextStage);
    form.set("resumeId", job.resumeId ?? "");
    const res = await updateJob(form);
    setDragMsg(`${job.company}: ${res}`);
  }

  return (
    <section className="work-card" id="tracker">
      <div className="tracker-head">
        <h2>Application tracker</h2>
        <div className="tracker-tabs">
          <button
            type="button"
            className={view === "list" ? "" : "secondary"}
            onClick={() => setView("list")}
          >
            List
          </button>
          <button
            type="button"
            className={view === "kanban" ? "" : "secondary"}
            onClick={() => setView("kanban")}
          >
            Kanban board
          </button>
        </div>
      </div>

      {initialJobs
        .filter((j) => !j.archived && j.followUp)
        .sort((a, b) => a.followUp!.localeCompare(b.followUp!))
        .map((j) => (
          <p key={j.id}>
            Follow up {j.followUp} · <a href={"/workspace/application/" + j.id}>{j.company}</a>
          </p>
        ))}

      <details open={!initialJobs.length}>
        <summary>Add a posting</summary>
        <TaskForm action={saveJob} submit="Save posting">
          <label>
            Job title
            <input name="title" required maxLength={160} />
          </label>
          <label>
            Employer
            <input name="company" required maxLength={160} />
          </label>
          <label>
            Posting URL
            <input name="url" type="url" required placeholder="https://" maxLength={2048} />
          </label>
          <label>
            Job description
            <textarea name="description" rows={4} maxLength={30000} />
          </label>
        </TaskForm>
      </details>

      <details>
        <summary>Import applications from CSV</summary>
        <TaskForm action={importJobsCsv} submit="Import CSV">
          <label>
            Rows (title,company,https-url,status)
            <textarea
              name="csv"
              rows={3}
              placeholder="Product Analyst,Acme,https://example.com/jobs/1,Applied"
            />
          </label>
        </TaskForm>
      </details>

      {initialJobs.length > 0 && (
        <div className="tracker-filters">
          <label>
            Filter tracker
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, role, or notes…"
            />
          </label>
          <label>
            Status filter
            <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
              <option value="ALL">All</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
              <option value="newest">Newest first</option>
              <option value="company">Employer A–Z</option>
              <option value="followup">Follow-up due</option>
            </select>
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
        </div>
      )}

      {dragMsg && <p role="status">{dragMsg}</p>}

      {view === "list" ? (
        filtered.map((j) => (
          <article key={j.id} className="entry">
            <h3>{j.title}</h3>
            <p>
              {j.company} ·{" "}
              <a href={j.url} rel="noreferrer" target="_blank">
                Open employer application ↗
              </a>
            </p>
            <p>
              <a href={"/workspace/application/" + j.id}>Open application workspace</a> ·{" "}
              <a href={"/workspace/tools?job=" + j.id}>Check readiness</a>
            </p>
            <TaskForm action={updateJob} submit="Update application">
              <input type="hidden" name="id" value={j.id} />
              <label>
                Stage
                <select key={j.status} name="status" defaultValue={j.status}>
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Resume used
                <select key={j.resumeId ?? ""} name="resumeId" defaultValue={j.resumeId ?? ""}>
                  <option value="">Choose a version</option>
                  {resumes.map((r) => (
                    <option value={r.id} key={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </label>
            </TaskForm>
            <div className="tracker-actions">
              <TaskForm action={archiveJob} submit={j.archived ? "Restore" : "Archive"}>
                <input type="hidden" name="id" value={j.id} />
                <input type="hidden" name="archived" value={String(!j.archived)} />
              </TaskForm>
              <TaskForm action={deleteJob} submit="Delete">
                <input type="hidden" name="id" value={j.id} />
              </TaskForm>
            </div>
          </article>
        ))
      ) : (
        <DndContext onDragEnd={(e) => void onDragEnd(e)}>
          <div className="kanban-grid">
            {statuses.map((stage) => (
              <KanbanColumn
                key={stage}
                stage={stage}
                items={filtered.filter((j) => j.status === stage)}
              />
            ))}
          </div>
        </DndContext>
      )}
    </section>
  );
}

function KanbanColumn({ stage, items }: { stage: string; items: JobEntry[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div ref={setNodeRef} className={`kanban-col${isOver ? " kanban-over" : ""}`}>
      <h3>
        {stage} ({items.length})
      </h3>
      {items.map((item) => (
        <KanbanCard key={item.id} item={item} />
      ))}
    </div>
  );
}

function KanbanCard({ item }: { item: JobEntry }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id: item.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <article ref={setNodeRef} style={style} {...listeners} {...attributes} className="kanban-card">
      <strong>{item.title}</strong>
      <p>{item.company}</p>
      <a href={"/workspace/application/" + item.id}>Open workspace</a>
    </article>
  );
}
