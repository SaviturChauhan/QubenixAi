import { useEffect, useState } from "react";
import { CheckCircle2, AlertTriangle, Video, Calendar, User } from "lucide-react";
import Modal from "../ui/Modal";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import DeliverableLinkChip from "../ui/DeliverableLinkChip";
import apiClient, { getApiErrorMessage } from "../../api/client";
import { formatDate, shortDepartment } from "../../utils/formatters";
import toast from "react-hot-toast";

export default function MeetingReviewModal({ task, open, onClose, onReviewed }) {
  const [checklist, setChecklist] = useState({
    requirementsMet: false,
    repoVerified: false,
    edgeCasesDiscussed: false,
  });
  const [meetingNotes, setMeetingNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (task) {
      setChecklist({
        requirementsMet: false,
        repoVerified: false,
        edgeCasesDiscussed: false,
      });
      setMeetingNotes("");
    }
  }, [task]);

  if (!task) return null;

  const submission = task.submission || {};

  const handleMeetingAction = async (reviewStatus) => {
    if (reviewStatus === "Changes Requested" && !meetingNotes.trim()) {
      toast.error("Please log action items before requesting changes.");
      return;
    }

    const checkedSummary = [
      checklist.requirementsMet ? "Requirements met" : null,
      checklist.repoVerified ? "Code/repo verified" : null,
      checklist.edgeCasesDiscussed ? "Edge cases discussed" : null,
    ]
      .filter(Boolean)
      .join(" · ");

    const composedNote = meetingNotes.trim()
      ? meetingNotes.trim()
      : checkedSummary
        ? `Live sync sign-off (${checkedSummary})`
        : "Signed off directly during live sync";

    setSubmitting(true);
    try {
      const { data } = await apiClient.patch(`/tasks/${task._id}/review`, {
        reviewStatus,
        adminFeedback: composedNote,
        reviewedInMeeting: true,
      });
      toast.success(
        reviewStatus === "Approved"
          ? "Signed off in meeting — task marked Completed"
          : "Action items logged in meeting"
      );
      onReviewed?.(data.data);
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save meeting review"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Live Meeting Review"
      subtitle="Screen-share sign-off for 1:1 intern syncs"
      maxWidth="max-w-4xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Brief & Deliverable Chips */}
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-zinc-50 border border-[#E4E4E7] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-md bg-[#18181B] text-white flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#09090B] truncate">
                  {task.assignedTo?.name}
                </p>
                <p className="text-[11px] text-[#71717A] truncate">
                  {shortDepartment(task.assignedTo?.department)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Badge>{task.priority}</Badge>
              <Badge dot>{task.status}</Badge>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#09090B]">{task.title}</h3>
            <p className="text-xs text-[#52525B] leading-relaxed mt-1.5">
              {task.description}
            </p>
            <p className="text-[11px] text-[#71717A] mt-2 tabular-nums inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Target Deadline: {formatDate(task.deadline)}
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E4E4E7]">
            <p className="text-xs font-medium text-[#09090B]">Deliverables</p>
            {submission.isSubmitted ? (
              <div className="space-y-2.5">
                <p className="text-xs text-[#52525B] bg-zinc-50 p-3 rounded-lg border border-[#E4E4E7]">
                  {submission.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  <DeliverableLinkChip url={submission.githubUrl} />
                  <DeliverableLinkChip url={submission.documentLink} />
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#71717A] bg-zinc-50 p-3 rounded-lg border border-[#E4E4E7]">
                No async submission uploaded — reviewing work live in meeting.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Sign-Off Checklist & Notes */}
        <div className="space-y-4 lg:border-l lg:border-[#E4E4E7] lg:pl-6 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#09090B]">
              <Video className="h-4 w-4 text-[#2563EB]" />
              Live Sign-Off Checklist
            </div>

            <div className="space-y-2">
              {[
                { key: "requirementsMet", label: "Requirements & acceptance criteria met" },
                { key: "repoVerified", label: "Code / repository structure verified" },
                { key: "edgeCasesDiscussed", label: "Edge cases & testing discussed in sync" },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[#E4E4E7] hover:bg-zinc-50 cursor-pointer text-xs text-[#09090B]"
                >
                  <input
                    type="checkbox"
                    checked={checklist[item.key]}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-zinc-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1.5">
                Live Meeting Notes / Action Items
              </label>
              <textarea
                rows={4}
                value={meetingNotes}
                onChange={(e) => setMeetingNotes(e.target.value)}
                placeholder="Capture decisions from the sync, follow-ups, or sign-off notes..."
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E4E4E7]">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant="amber"
              onClick={() => handleMeetingAction("Changes Requested")}
              disabled={submitting}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Log Action Items (Request Changes)
            </Button>
            <Button
              variant="success"
              onClick={() => handleMeetingAction("Approved")}
              loading={submitting}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Sign Off &amp; Mark Completed
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
