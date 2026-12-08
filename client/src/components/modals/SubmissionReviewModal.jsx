import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Calendar, User } from "lucide-react";
import Modal from "../ui/Modal";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import DeliverableLinkChip from "../ui/DeliverableLinkChip";
import apiClient, { getApiErrorMessage } from "../../api/client";
import { formatDate, shortDepartment } from "../../utils/formatters";
import toast from "react-hot-toast";

export default function SubmissionReviewModal({ task, open, onClose, onReviewed }) {
  const [adminFeedback, setAdminFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (task) {
      // Clear stale approval text if already approved so admin writes fresh feedback when changing review
      const prevStatus = task.submission?.reviewStatus;
      setAdminFeedback(
        prevStatus === "Approved" ? "" : task.submission?.adminFeedback || ""
      );
    }
  }, [task]);

  if (!task) return null;

  const submission = task.submission || {};

  const handleReview = async (reviewStatus) => {
    const trimmed = adminFeedback.trim();
    if (reviewStatus === "Changes Requested") {
      if (!trimmed) {
        toast.error("Please enter feedback explaining the requested changes.");
        return;
      }
      if (
        submission.reviewStatus === "Approved" &&
        trimmed === (submission.adminFeedback || "").trim()
      ) {
        toast.error("Please enter updated feedback before requesting changes.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const { data } = await apiClient.patch(`/tasks/${task._id}/review`, {
        reviewStatus,
        adminFeedback: trimmed,
        reviewedInMeeting: false,
      });
      toast.success(
        reviewStatus === "Approved"
          ? "Submission approved and task marked Completed"
          : "Changes requested — intern notified"
      );
      onReviewed?.(data.data);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to submit review"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Async Submission Review"
      subtitle={task.title}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-zinc-50 border border-[#E4E4E7]">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-md bg-[#18181B] text-white flex items-center justify-center">
              <User className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#09090B]">
                {task.assignedTo?.name || "Assigned Intern"}
              </p>
              <p className="text-[11px] text-[#71717A]">
                {shortDepartment(task.assignedTo?.department)} · {task.assignedTo?.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge>{task.priority}</Badge>
            <Badge dot>{submission.reviewStatus || "Not Submitted"}</Badge>
          </div>
        </div>

        {/* Task Requirement Summary */}
        <div>
          <p className="text-xs font-medium text-[#09090B] mb-1">Requirement</p>
          <p className="text-xs text-[#52525B] leading-relaxed bg-zinc-50 p-3 rounded-lg border border-[#E4E4E7]">
            {task.description}
          </p>
          <div className="flex items-center gap-4 mt-2 text-[11px] text-[#71717A] tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Deadline: {formatDate(task.deadline)}
            </span>
            {submission.submittedAt && (
              <span>
                Submitted {submission.version ? `v${submission.version} · ` : ""}
                {formatDate(submission.submittedAt)}
              </span>
            )}
          </div>
        </div>

        {/* Submitted Work */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#09090B]">Submitted Deliverable</p>
          {submission.isSubmitted ? (
            <>
              <div className="p-3 rounded-lg bg-white border border-[#E4E4E7] text-xs text-[#09090B] leading-relaxed">
                {submission.description || "No description provided."}
              </div>

              <div className="flex flex-wrap gap-2">
                <DeliverableLinkChip url={submission.githubUrl} />
                <DeliverableLinkChip url={submission.documentLink} />
              </div>
            </>
          ) : (
            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-800">
              No async submission uploaded yet. Use <strong>Review in Meeting</strong> if
              you are signing this off during a live sync.
            </div>
          )}
        </div>

        {/* Admin Feedback */}
        <div>
          <label className="block text-xs font-medium text-[#09090B] mb-1.5">
            Review Feedback {submission.reviewStatus === "Approved" && "(enter fresh notes to request changes)"}
          </label>
          <textarea
            rows={3}
            value={adminFeedback}
            onChange={(e) => setAdminFeedback(e.target.value)}
            placeholder="Share review notes or specific items to revise..."
            className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="amber"
            onClick={() => handleReview("Changes Requested")}
            disabled={submitting || !submission.isSubmitted}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Request Changes
          </Button>
          <Button
            variant="success"
            onClick={() => handleReview("Approved")}
            loading={submitting}
            disabled={!submission.isSubmitted}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve &amp; Complete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
