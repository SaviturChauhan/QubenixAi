import { useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Pencil,
  Trash2,
  Video,
  FileCheck2,
  Play,
  Send,
} from "lucide-react";
import Drawer from "../ui/Drawer";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import Select from "../ui/Select";
import DeliverableLinkChip from "../ui/DeliverableLinkChip";
import {
  TASK_STATUSES,
  formatDate,
  formatRelativeTime,
  getDeadlineMeta,
  getInitials,
  shortDepartment,
} from "../../utils/formatters";

export default function TaskDetailDrawer({
  task,
  open,
  onClose,
  role = "admin",
  onStatusChange,
  onEdit,
  onDelete,
  onReview,
  onMeetingReview,
  onSubmitWork,
}) {
  const [historyOpen, setHistoryOpen] = useState(false);

  if (!task) return null;

  const deadlineMeta = getDeadlineMeta(task.deadline, task.status);
  const sub = task.submission || {};
  const history = task.submissionHistory || [];
  const activity = [...(task.activityLog || [])].reverse();

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={task.title}
      subtitle={`Created ${formatDate(task.createdAt)}`}
      width="max-w-xl"
    >
      <div className="space-y-6">
        {/* Status & Metadata Badges */}
        <div className="flex flex-wrap items-center gap-2">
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

        {/* Assignee & Deadline Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-zinc-50 border border-[#E4E4E7]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-md bg-[#18181B] text-white text-[11px] font-medium flex items-center justify-center shrink-0 font-mono-code">
              {getInitials(task.assignedTo?.name)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#09090B] truncate">
                {task.assignedTo?.name || "Unassigned"}
              </p>
              <p className="text-[11px] text-[#71717A] truncate">
                {shortDepartment(task.assignedTo?.department)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#52525B] sm:justify-end tabular-nums">
            <Calendar className="h-3.5 w-3.5 text-[#71717A]" />
            <span>Due {formatDate(task.deadline)}</span>
          </div>
        </div>

        {/* Description */}
        <div>
          <h3 className="text-xs font-semibold text-[#09090B] mb-1.5">Description</h3>
          <p className="text-sm text-[#52525B] leading-relaxed whitespace-pre-line">
            {task.description}
          </p>
        </div>

        {/* Quick Actions */}
        {role === "admin" ? (
          <div className="p-3.5 rounded-lg border border-[#E4E4E7] bg-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#52525B]">Status:</span>
                <Select
                  size="sm"
                  className="w-36"
                  value={task.status}
                  onChange={(val) => onStatusChange?.(task._id, val)}
                  options={TASK_STATUSES}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {onEdit && (
                  <Button size="xs" variant="secondary" onClick={() => onEdit(task)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}
                {onDelete && (
                  <Button size="xs" variant="ghost" onClick={() => onDelete(task)}>
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                  </Button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100">
              {sub.isSubmitted && onReview && (
                <Button size="xs" variant="secondary" onClick={() => onReview(task)}>
                  <FileCheck2 className="h-3.5 w-3.5" />
                  Async Review
                </Button>
              )}
              {task.status !== "Completed" && onMeetingReview && (
                <Button size="xs" onClick={() => onMeetingReview(task)}>
                  <Video className="h-3.5 w-3.5" />
                  Review in Meeting
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {task.status === "Pending" && onStatusChange && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onStatusChange(task._id, "In Progress")}
              >
                <Play className="h-3.5 w-3.5" />
                Start Task
              </Button>
            )}
            {task.status !== "Completed" && onSubmitWork && (
              <Button size="sm" onClick={() => onSubmitWork(task)}>
                <Send className="h-3.5 w-3.5" />
                {sub.isSubmitted ? "Resubmit Work" : "Submit Work"}
              </Button>
            )}
          </div>
        )}

        {/* Current Submission */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#09090B]">
              Deliverables {sub.version ? `(v${sub.version})` : ""}
            </h3>
            {sub.submittedAt && (
              <span className="text-[11px] text-[#71717A] tabular-nums">
                Submitted {formatRelativeTime(sub.submittedAt)}
              </span>
            )}
          </div>

          {sub.isSubmitted ? (
            <div className="p-3.5 rounded-lg border border-[#E4E4E7] bg-zinc-50/60 space-y-3">
              <p className="text-xs text-[#09090B] leading-relaxed">{sub.description}</p>
              <div className="flex flex-wrap gap-2">
                <DeliverableLinkChip url={sub.githubUrl} compact />
                <DeliverableLinkChip url={sub.documentLink} compact />
              </div>
              {sub.adminFeedback && (
                <div className="p-2.5 rounded-md bg-white border border-[#E4E4E7] text-xs text-[#52525B]">
                  <span className="font-medium text-[#09090B]">Review Note: </span>
                  {sub.adminFeedback}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#71717A] italic">No submission uploaded yet.</p>
          )}
        </div>

        {/* Previous Versions (Collapsible) */}
        {history.length > 0 && (
          <div className="border border-[#E4E4E7] rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              className="w-full px-3.5 py-2.5 bg-zinc-50 flex items-center justify-between text-xs font-medium text-[#09090B] cursor-pointer hover:bg-zinc-100 transition-colors"
            >
              <span>Previous Submission Versions ({history.length})</span>
              {historyOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-[#71717A]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" />
              )}
            </button>
            {historyOpen && (
              <div className="divide-y divide-[#E4E4E7] bg-white">
                {[...history].reverse().map((item) => (
                  <div key={item.version} className="p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#09090B] font-mono-code">
                        v{item.version}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge dot>{item.reviewStatus}</Badge>
                        <span className="text-[11px] text-[#71717A] tabular-nums">
                          {formatDate(item.submittedAt)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-[#52525B]">{item.description}</p>
                    <div className="flex flex-wrap gap-2">
                      <DeliverableLinkChip url={item.githubUrl} compact />
                      <DeliverableLinkChip url={item.documentLink} compact />
                    </div>
                    {item.adminFeedback && (
                      <p className="text-[11px] text-[#71717A]">
                        Feedback: {item.adminFeedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Activity Timeline */}
        <div>
          <h3 className="text-xs font-semibold text-[#09090B] mb-3">Activity Timeline</h3>
          {activity.length === 0 ? (
            <p className="text-xs text-[#71717A]">No activity recorded yet.</p>
          ) : (
            <div className="relative pl-4 space-y-4 before:content-[''] before:absolute before:left-[5px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-[#E4E4E7]">
              {activity.map((entry, idx) => (
                <div key={idx} className="relative">
                  <span className="absolute -left-4 top-1.5 h-2.5 w-2.5 rounded-full bg-white border-2 border-[#2563EB]" />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#09090B]">{entry.action}</p>
                    <span className="text-[11px] text-[#71717A] tabular-nums inline-flex items-center gap-1 shrink-0">
                      <Clock className="h-3 w-3" />
                      {formatRelativeTime(entry.timestamp)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717A] mt-0.5">
                    {entry.actorName}
                    {entry.note ? ` — ${entry.note}` : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
