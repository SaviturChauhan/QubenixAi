import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Briefcase,
  Play,
  Send,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Video,
  Calendar,
  Search,
} from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import StatCard from "../../components/ui/StatCard";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Select from "../../components/ui/Select";
import EmptyState from "../../components/ui/EmptyState";
import DeliverableLinkChip from "../../components/ui/DeliverableLinkChip";
import TaskDetailDrawer from "../../components/modals/TaskDetailDrawer";
import { SkeletonBlock } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/AuthContext";
import apiClient, { getApiErrorMessage } from "../../api/client";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  formatDate,
  getDeadlineMeta,
  isValidHttpUrl,
  shortDepartment,
} from "../../utils/formatters";
import toast from "react-hot-toast";

function MiniProgressTracker({ task }) {
  const sub = task.submission || {};
  const step1 = true; // Assigned
  const step2 = task.status === "In Progress" || task.status === "Completed" || sub.isSubmitted;
  const step3 = Boolean(sub.isSubmitted || sub.reviewedInMeeting);
  const step4 = task.status === "Completed" || sub.reviewStatus === "Approved";

  const steps = [
    { label: "Assigned", active: step1 },
    { label: "In Progress", active: step2 },
    { label: "Submitted", active: step3 },
    { label: "Approved", active: step4 },
  ];

  return (
    <div className="flex items-center gap-1.5 pt-1">
      {steps.map((step, idx) => (
        <div key={step.label} className="flex items-center gap-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                step.active ? "bg-[#2563EB]" : "bg-zinc-200"
              }`}
            />
            <span
              className={`text-[11px] truncate ${
                step.active ? "text-[#09090B] font-medium" : "text-[#71717A]"
              }`}
            >
              {step.label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div
              className={`h-px flex-1 min-w-[8px] ${
                steps[idx + 1].active ? "bg-[#2563EB]/40" : "bg-zinc-200"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default function InternDashboard() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const internProfile = user?.internProfile;

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [fetchError, setFetchError] = useState("");

  const [detailTask, setDetailTask] = useState(null);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [submitForm, setSubmitForm] = useState({
    description: "",
    githubUrl: "",
    documentLink: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get("search");
    if (paramSearch !== null) {
      setSearch(paramSearch);
    }
  }, [searchParams]);

  const loadMyTasks = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const { data } = await apiClient.get("/tasks");
      const fetched = data.data || [];
      setTasks(fetched);
      setDetailTask((prev) =>
        prev ? fetched.find((t) => t._id === prev._id) || null : null
      );
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to load your assigned tasks");
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyTasks();
  }, [loadMyTasks]);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const { data } = await apiClient.patch(`/tasks/${taskId}/status`, {
        status: newStatus,
      });
      toast.success(`Task moved to ${newStatus}`);
      const updated = data.data;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      setDetailTask((prev) => (prev && prev._id === taskId ? updated : prev));
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update task status"));
    }
  };

  const openSubmitModal = (task) => {
    setSubmitTarget(task);
    setSubmitForm({
      description: task.submission?.description || "",
      githubUrl: task.submission?.githubUrl || "",
      documentLink: task.submission?.documentLink || "",
    });
  };

  const handleSubmitWork = async (e) => {
    e.preventDefault();
    const desc = submitForm.description.trim();
    const gh = submitForm.githubUrl.trim();
    const doc = submitForm.documentLink.trim();

    if (desc.length < 10) {
      toast.error("Please write a summary of at least 10 characters.");
      return;
    }
    if (gh && !isValidHttpUrl(gh)) {
      toast.error("GitHub URL must be a valid http:// or https:// link.");
      return;
    }
    if (doc && !isValidHttpUrl(doc)) {
      toast.error("Document link must be a valid http:// or https:// link.");
      return;
    }
    if (!gh && !doc && desc.length < 25) {
      toast.error("Provide a GitHub/document link or a detailed summary (25+ chars).");
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post(`/tasks/${submitTarget._id}/submit`, {
        description: desc,
        githubUrl: gh,
        documentLink: doc,
      });
      toast.success("Work submitted for admin review");
      setSubmitTarget(null);
      loadMyTasks();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to submit work"));
    } finally {
      setSubmitting(false);
    }
  };

  const totalCount = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === "In Progress").length;
  const completedCount = tasks.filter((t) => t.status === "Completed").length;
  const pendingReviewCount = tasks.filter(
    (t) => t.submission?.reviewStatus === "Pending Review"
  ).length;
  const completionPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredTasks = tasks.filter((t) => {
    if (statusFilter !== "All" && t.status !== statusFilter) return false;
    if (priorityFilter !== "All" && t.priority !== priorityFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // SVG completion ring math
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (completionPct / 100) * circumference;

  return (
    <AppShell
      title="My Tasks"
      subtitle="Track assigned deliverables, update progress, and submit work"
    >
      <div className="space-y-5 animate-fade-in">
        {/* Clean White Welcome Header */}
        <div className="qubenix-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-1 self-stretch rounded-full bg-[#2563EB] shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-[#09090B] tracking-tight">
                {user?.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-[#52525B]">
                {internProfile?.department && (
                  <span>{shortDepartment(internProfile.department)}</span>
                )}
                {internProfile?.status && <Badge dot>{internProfile.status}</Badge>}
                {internProfile?.joiningDate && (
                  <span className="text-[#71717A] tabular-nums">
                    Joined {formatDate(internProfile.joiningDate)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[11px] text-[#71717A]">Completion</p>
              <p className="text-sm font-semibold text-[#09090B] tabular-nums">
                {completedCount}/{totalCount} tasks
              </p>
            </div>
            <div className="relative h-12 w-12 flex items-center justify-center">
              <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  fill="none"
                  stroke="#E4E4E7"
                  strokeWidth="4"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="4"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[11px] font-semibold text-[#09090B] tabular-nums">
                {completionPct}%
              </span>
            </div>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard
            label="Assigned"
            value={totalCount}
            subtext="Total deliverables"
            icon={Briefcase}
          />
          <StatCard
            label="In Progress"
            value={inProgressCount}
            subtext="Currently active"
            icon={Clock}
          />
          <StatCard
            label="Completed"
            value={completedCount}
            subtext={`${completionPct}% done`}
            icon={CheckCircle2}
          />
          <StatCard
            label="Pending Review"
            value={pendingReviewCount}
            subtext="Awaiting feedback"
            icon={Send}
          />
        </div>

        {/* Filter Bar */}
        <div className="qubenix-card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search my tasks..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <Select
              size="sm"
              className="min-w-[140px]"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                { value: "All", label: "All Priorities" },
                ...TASK_PRIORITIES.map((p) => ({
                  value: p,
                  label: `${p} Priority`,
                })),
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-0.5 bg-zinc-100 p-1 rounded-lg border border-[#E4E4E7]">
            {["All", ...TASK_STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === status
                    ? "bg-white text-[#09090B] shadow-2xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Task Cards */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-36 w-full" />
            ))}
          </div>
        ) : fetchError ? (
          <EmptyState
            icon={AlertTriangle}
            title="Unable to load your tasks"
            description={fetchError}
            action={
              <Button size="sm" onClick={loadMyTasks}>
                Retry
              </Button>
            }
          />
        ) : filteredTasks.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No tasks match this filter"
            description="Reset your filters or check back when new deliverables are assigned."
            action={
              (search || statusFilter !== "All" || priorityFilter !== "All") && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("All");
                    setPriorityFilter("All");
                  }}
                >
                  Reset Filters
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredTasks.map((task) => {
              const deadlineMeta = getDeadlineMeta(task.deadline, task.status);
              const sub = task.submission || {};
              const changesRequested = sub.reviewStatus === "Changes Requested";

              return (
                <div
                  key={task._id}
                  onClick={() => setDetailTask(task)}
                  className="qubenix-card qubenix-card-hover p-5 space-y-3.5 cursor-pointer"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge dot>{task.status}</Badge>
                        <Badge>{task.priority}</Badge>
                        <Badge tone={deadlineMeta.tone}>{deadlineMeta.label}</Badge>
                        {sub.isSubmitted && <Badge dot>{sub.reviewStatus}</Badge>}
                        {sub.reviewedInMeeting && (
                          <Badge tone="accent">
                            <Video className="h-3 w-3" />
                            Reviewed in Meeting
                          </Badge>
                        )}
                      </div>

                      <h3 className="text-sm font-semibold text-[#09090B] pt-1">
                        {task.title}
                      </h3>
                      <p className="text-xs text-[#52525B] leading-relaxed">
                        {task.description}
                      </p>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {task.status === "Pending" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleStatusChange(task._id, "In Progress")}
                        >
                          <Play className="h-3.5 w-3.5" />
                          Start Task
                        </Button>
                      )}

                      {task.status !== "Completed" && !changesRequested && (
                        <Button size="sm" onClick={() => openSubmitModal(task)}>
                          <Send className="h-3.5 w-3.5" />
                          {sub.isSubmitted ? "Update Submission" : "Submit Work"}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* 4-Step Mini Progress Tracker */}
                  <MiniProgressTracker task={task} />

                  {/* Amber Callout Banner on Changes Requested */}
                  {changesRequested && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="p-3.5 rounded-lg bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">Changes Requested</p>
                          <p className="mt-0.5 text-amber-800">{sub.adminFeedback}</p>
                        </div>
                      </div>
                      <Button
                        size="xs"
                        variant="amber"
                        onClick={() => openSubmitModal(task)}
                        className="shrink-0"
                      >
                        <Send className="h-3 w-3" />
                        Resubmit Work
                      </Button>
                    </div>
                  )}

                  {/* Approval Feedback Note */}
                  {!changesRequested && sub.adminFeedback && (
                    <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/80 text-xs text-emerald-900 flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-medium">Review Note: </span>
                        {sub.adminFeedback}
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-zinc-100 text-[11px] text-[#71717A]">
                    <div
                      className="flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        Due {formatDate(task.deadline)}
                      </span>
                      <DeliverableLinkChip url={sub.githubUrl} compact />
                      <DeliverableLinkChip url={sub.documentLink} compact />
                    </div>
                    {sub.submittedAt && (
                      <span className="tabular-nums">
                        Submitted {sub.version ? `v${sub.version} · ` : ""}
                        {formatDate(sub.submittedAt)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Submit Work Modal */}
      <Modal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={
          submitTarget?.submission?.isSubmitted
            ? "Resubmit Work"
            : "Submit Completed Work"
        }
        subtitle={submitTarget?.title}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmitWork} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#09090B] mb-1">
              Implementation Summary *
            </label>
            <textarea
              rows={4}
              required
              value={submitForm.description}
              onChange={(e) =>
                setSubmitForm({ ...submitForm, description: e.target.value })
              }
              placeholder="Summarize what you built, tested, and verified..."
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#09090B] mb-1">
              GitHub Repository / PR URL
            </label>
            <input
              type="url"
              value={submitForm.githubUrl}
              onChange={(e) =>
                setSubmitForm({ ...submitForm, githubUrl: e.target.value })
              }
              placeholder="https://github.com/org/repo"
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#09090B] mb-1">
              Supporting Document / Figma / Spec Link
            </label>
            <input
              type="url"
              value={submitForm.documentLink}
              onChange={(e) =>
                setSubmitForm({ ...submitForm, documentLink: e.target.value })
              }
              placeholder="https://..."
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <p className="text-[11px] text-[#71717A]">
            Provide at least one link (GitHub or Document) or a detailed summary (25+ characters).
          </p>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button variant="secondary" onClick={() => setSubmitTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              <Send className="h-3.5 w-3.5" />
              Submit for Review
            </Button>
          </div>
        </form>
      </Modal>

      <TaskDetailDrawer
        task={detailTask}
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        role="intern"
        onStatusChange={handleStatusChange}
        onSubmitWork={(t) => {
          setDetailTask(null);
          openSubmitModal(t);
        }}
      />
    </AppShell>
  );
}
