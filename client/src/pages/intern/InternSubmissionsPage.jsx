import { useCallback, useEffect, useState } from "react";
import { FileCheck2, Video, Calendar, ChevronDown, ChevronUp, AlertCircle } from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import DeliverableLinkChip from "../../components/ui/DeliverableLinkChip";
import { SkeletonBlock } from "../../components/ui/Skeleton";
import apiClient, { getApiErrorMessage } from "../../api/client";
import { formatDate } from "../../utils/formatters";
import toast from "react-hot-toast";

const FILTERS = ["All", "Pending Review", "Approved", "Changes Requested"];

export default function InternSubmissionsPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");
  const [expandedHistory, setExpandedHistory] = useState({});
  const [fetchError, setFetchError] = useState("");

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const { data } = await apiClient.get("/tasks");
      const all = data.data || [];
      setTasks(
        all.filter(
          (t) => t.submission?.isSubmitted || (t.submissionHistory || []).length > 0
        )
      );
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to load your submissions");
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const filtered = tasks.filter((t) =>
    filter === "All" ? true : t.submission?.reviewStatus === filter
  );

  return (
    <AppShell
      title="My Submissions"
      subtitle="Version history, review outcomes, and feedback across submitted work"
    >
      <div className="space-y-4 animate-fade-in">
        <div className="qubenix-card p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#52525B] tabular-nums">
            {filtered.length} submission{filtered.length === 1 ? "" : "s"}
          </p>

          <div className="flex flex-wrap items-center gap-0.5 bg-zinc-100 p-1 rounded-lg border border-[#E4E4E7]">
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  filter === item
                    ? "bg-white text-[#09090B] shadow-2xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-32 w-full" />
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
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No submissions in this view"
            description="When you submit deliverables on My Tasks, their review history will appear here."
          />
        ) : (
          <div className="space-y-3.5">
            {filtered.map((task) => {
              const sub = task.submission || {};
              const history = task.submissionHistory || [];
              const isExpanded = Boolean(expandedHistory[task._id]);

              return (
                <div key={task._id} className="qubenix-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge dot>{sub.reviewStatus}</Badge>
                      {sub.version > 0 && (
                        <span className="text-[11px] font-mono-code text-[#52525B] bg-zinc-100 border border-[#E4E4E7] px-2 py-0.5 rounded-full">
                          v{sub.version}
                        </span>
                      )}
                      {sub.reviewedInMeeting && (
                        <Badge tone="accent">
                          <Video className="h-3 w-3" />
                          Signed Off in Meeting
                        </Badge>
                      )}
                    </div>
                    {sub.submittedAt && (
                      <span className="text-[11px] text-[#71717A] tabular-nums inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Submitted {formatDate(sub.submittedAt)}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[#09090B]">{task.title}</h3>
                    <p className="text-xs text-[#52525B] mt-1 leading-relaxed">
                      {sub.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <DeliverableLinkChip url={sub.githubUrl} compact />
                    <DeliverableLinkChip url={sub.documentLink} compact />
                  </div>

                  {sub.adminFeedback && (
                    <div className="p-3 rounded-lg bg-zinc-50 border border-[#E4E4E7] text-xs text-[#52525B]">
                      <span className="font-medium text-[#09090B]">Admin Feedback: </span>
                      {sub.adminFeedback}
                    </div>
                  )}

                  {history.length > 0 && (
                    <div className="border border-[#E4E4E7] rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistory((prev) => ({
                            ...prev,
                            [task._id]: !prev[task._id],
                          }))
                        }
                        className="w-full px-3 py-2 bg-zinc-50 flex items-center justify-between text-xs font-medium text-[#09090B] hover:bg-zinc-100 cursor-pointer"
                      >
                        <span>Prior Versions ({history.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5 text-[#71717A]" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="divide-y divide-[#E4E4E7] bg-white">
                          {[...history].reverse().map((ver) => (
                            <div key={ver.version} className="p-3 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold font-mono-code text-[#09090B]">
                                  v{ver.version}
                                </span>
                                <div className="flex items-center gap-2">
                                  <Badge dot>{ver.reviewStatus}</Badge>
                                  <span className="text-[11px] text-[#71717A] tabular-nums">
                                    {formatDate(ver.submittedAt)}
                                  </span>
                                </div>
                              </div>
                              <p className="text-xs text-[#52525B]">{ver.description}</p>
                              <div className="flex flex-wrap gap-2">
                                <DeliverableLinkChip url={ver.githubUrl} compact />
                                <DeliverableLinkChip url={ver.documentLink} compact />
                              </div>
                              {ver.adminFeedback && (
                                <p className="text-[11px] text-[#71717A]">
                                  Feedback: {ver.adminFeedback}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
