import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FolderKanban, Loader2, Plus, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { QualityBadge } from "../components/common/Badges";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ApiError, api } from "../services/api";
import { SUPPORTED_LANGUAGES } from "../utils/languages";
import type { Project, SupportedLanguage } from "../types";

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [primaryLang, setPrimaryLang] = useState<SupportedLanguage>("python");
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      setProjects(await api.listProjects());
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProjects();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setErrorMsg("Project name must be at least 2 characters.");
      return;
    }
    setErrorMsg(null);
    setCreating(true);
    try {
      const created = await api.createProject({
        name: name.trim(),
        description: description.trim(),
        primary_language: primaryLang,
      });
      setProjects((prev) => [created, ...prev]);
      setName("");
      setDescription("");
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Could not create project.");
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await api.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Could not delete project.");
    }
  };

  return (
    <AppShell
      title="Projects"
      subtitle="Organize related code modules, audits, and refactorings into dedicated workspaces"
    >
      <div className="space-y-6">
        {errorMsg && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* New Project Form */}
        <form onSubmit={handleCreate} className="glass-card rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-white">Create New Project</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <div>
              <label htmlFor="proj-name" className="block text-xs font-semibold text-slate-300">
                Project Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="proj-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Auth Microservice"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="proj-lang" className="block text-xs font-semibold text-slate-300">
                Primary Language
              </label>
              <select
                id="proj-lang"
                value={primaryLang}
                onChange={(e) => setPrimaryLang(e.target.value as SupportedLanguage)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="proj-desc" className="block text-xs font-semibold text-slate-300">
                Description
              </label>
              <input
                id="proj-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Refactoring scope or repository notes"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-700 bg-[#070b17] px-3 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                Create Project
              </button>
            </div>
          </div>
        </form>

        {/* Project Cards */}
        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
            Loading projects...
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <article key={project.id} className="glass-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-sky-400">
                        <FolderKanban className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-white">{project.name}</h3>
                        <span className="font-mono text-xs uppercase text-slate-400">
                          {project.primary_language}
                        </span>
                      </div>
                    </div>
                    {project.latest_quality_score != null && (
                      <QualityBadge score={project.latest_quality_score} />
                    )}
                  </div>

                  <p className="mt-3 text-sm text-slate-300">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-3.5">
                  <span className="text-xs text-slate-400">
                    {project.session_count} {project.session_count === 1 ? "session" : "sessions"}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link
                      to="/workspace"
                      className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                    >
                      Open Workspace
                    </Link>
                    <button
                      type="button"
                      aria-label={`Delete project ${project.name}`}
                      onClick={() => setDeleteTarget(project)}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          destructive
          title="Delete project?"
          description={`Deleting "${deleteTarget?.name || ""}" also removes its attached code sessions from your history.`}
          confirmLabel="Delete Project"
          cancelLabel="Keep Project"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </AppShell>
  );
}
