import { useCallback, useEffect, useState } from "react";
import { FileCheck2, Video, Search, Calendar, AlertCircle } from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import DeliverableLinkChip from "../../components/ui/DeliverableLinkChip";
import { SkeletonBlock } from "../../components/ui/Skeleton";
import SubmissionReviewModal from "../../components/modals/SubmissionReviewModal";
import MeetingReviewModal from "../../components/modals/MeetingReviewModal";
import TaskDetailDrawer from "../../components/modals/TaskDetailDrawer";
import apiClient, { getApiErrorMessage } from "../../api/client";
import { formatDate, shortDepartment } from "../../utils/formatters";
import toast from "react-hot-toast";

const REVIEW_FILTERS = ["All", "Pending Review", "Approved", "Changes Requested"];

export default function SubmissionsPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewFilter, setReviewFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [meetingTask, setMeetingTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [fetchError, setFetchError] = useState("");

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const { data } = await apiClient.get("/tasks", {
        params: {
          search: search.trim() || undefined,
          reviewStatus: reviewFilter !== "All" ? reviewFilter : undefined,
        },
      });
      const allTasks = data.data || [];
      const submittedOnly = allTasks.filter(
        (t) =>
          t.submission?.isSubmitted ||
          t.submission?.reviewedInMeeting ||
          t.submission?.reviewStatus !== "Not Submitted"
      );
      setTasks(submittedOnly);
      setDetailTask((prev) =>
        prev ? submittedOnly.find((t) => t._id === prev._id) || null : null
      );
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to load submissions");
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [search, reviewFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSubmissions();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadSubmissions]);

  return (
    <AppShell
      title="Submissions"
      subtitle="Review GitHub repositories, documentation links, and live meeting sign-offs"
    >
      <div className="space-y-4 animate-fade-in">
        {/* Filters */}
        <div className="qubenix-card p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search submissions by task title..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-0.5 bg-zinc-100 p-1 rounded-lg border border-[#E4E4E7]">
            {REVIEW_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setReviewFilter(filter)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  reviewFilter === filter
                    ? "bg-white text-[#09090B] shadow-2xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-28 w-full" />
            ))}
          </div>
        ) : fetchError ? (
          <EmptyState
            icon={AlertCircle}
            title="Unable to load submissions"
            description={fetchError}
            action={
              <Button size="sm" onClick={loadSubmissions}>
                Retry
              </Button>
            }
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No submissions in this queue"
            description="Submitted deliverables and meeting-reviewed tasks appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {tasks.map((task) => {
              const sub = task.submission || {};
              return (
                <div
                  key={task._id}
                  onClick={() => setDetailTask(task)}
                  className="qubenix-card qubenix-card-hover p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-2.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge dot>{sub.reviewStatus || "Not Submitted"}</Badge>
                      <Badge>{task.priority}</Badge>
                      {sub.version > 0 && (
                        <span className="text-[11px] font-mono-code text-[#71717A] bg-zinc-100 border border-[#E4E4E7] px-2 py-0.5 rounded-full">
                          v{sub.version}
                        </span>
                      )}
                      {sub.reviewedInMeeting && (
                        <Badge tone="accent">
                          <Video className="h-3 w-3" />
                          Reviewed in Meeting
                        </Badge>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-[#09090B]">
                        {task.title}
                      </h3>
                      <p className="text-xs text-[#71717A] mt-0.5">
                        {task.assignedTo?.name} · {shortDepartment(task.assignedTo?.department)}
                      </p>
                    </div>

                    {sub.description && (
                      <p className="text-xs text-[#52525B] line-clamp-2 leading-relaxed">
                        {sub.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <DeliverableLinkChip url={sub.githubUrl} compact />
                      <DeliverableLinkChip url={sub.documentLink} compact />
                      {sub.submittedAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#71717A] tabular-nums">
                          <Calendar className="h-3 w-3" />
                          Submitted {formatDate(sub.submittedAt)}
                        </span>
                      )}
                    </div>

                    {sub.adminFeedback && (
                      <div className="p-2.5 rounded-lg bg-zinc-50 border border-[#E4E4E7] text-xs text-[#52525B]">
                        <span className="font-medium text-[#09090B]">Review Note: </span>
                        {sub.adminFeedback}
                      </div>
                    )}
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setMeetingTask(task)}
                    >
                      <Video className="h-3.5 w-3.5" />
                      Review in Meeting
                    </Button>
                    <Button
                      variant={sub.reviewStatus === "Pending Review" ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => setSelectedTask(task)}
                    >
                      {sub.reviewStatus === "Pending Review" ? "Async Review" : "Inspect"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TaskDetailDrawer
        task={detailTask}
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        role="admin"
        onReview={(t) => {
          setDetailTask(null);
          setSelectedTask(t);
        }}
        onMeetingReview={(t) => {
          setDetailTask(null);
          setMeetingTask(t);
        }}
      />

      <SubmissionReviewModal
        task={selectedTask}
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        onReviewed={loadSubmissions}
      />

      <MeetingReviewModal
        task={meetingTask}
        open={Boolean(meetingTask)}
        onClose={() => setMeetingTask(null)}
        onReviewed={loadSubmissions}
      />
    </AppShell>
  );
}
