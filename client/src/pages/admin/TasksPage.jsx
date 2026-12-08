import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Search,
  LayoutGrid,
  Table2,
  Pencil,
  Trash2,
  FileCheck2,
  Video,
  Calendar,
  CheckSquare,
  Download,
  GripVertical,
  AlertCircle,
} from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import Select from "../../components/ui/Select";
import ConfirmModal from "../../components/ui/ConfirmModal";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonBlock } from "../../components/ui/Skeleton";
import SubmissionReviewModal from "../../components/modals/SubmissionReviewModal";
import MeetingReviewModal from "../../components/modals/MeetingReviewModal";
import TaskDetailDrawer from "../../components/modals/TaskDetailDrawer";
import apiClient, { getApiErrorMessage } from "../../api/client";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  downloadCsv,
  formatDate,
  getDeadlineMeta,
  getInitials,
  shortDepartment,
  toDateInputValue,
} from "../../utils/formatters";
import toast from "react-hot-toast";

const EMPTY_TASK_FORM = {
  title: "",
  description: "",
  assignedTo: "",
  priority: "Medium",
  status: "Pending",
  deadline: toDateInputValue(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)),
};

export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("table");

  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [statusFilter, setStatusFilter] = useState(() => {
    const s = searchParams.get("status");
    return TASK_STATUSES.includes(s) ? s : "All";
  });
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [internFilter, setInternFilter] = useState(
    () => searchParams.get("internId") || "All"
  );
  const [overdueOnly, setOverdueOnly] = useState(
    () => searchParams.get("overdue") === "true"
  );
  const [fetchError, setFetchError] = useState("");

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formData, setFormData] = useState(EMPTY_TASK_FORM);
  const [saving, setSaving] = useState(false);

  const [detailTask, setDetailTask] = useState(null);
  const [reviewTask, setReviewTask] = useState(null);
  const [meetingTask, setMeetingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Drag-and-drop state
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const loadInterns = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/interns");
      setInterns(data.data || []);
    } catch {
      // Handled via main fetch
    }
  }, []);

  useEffect(() => {
    const paramStatus = searchParams.get("status");
    if (paramStatus && TASK_STATUSES.includes(paramStatus)) {
      setStatusFilter(paramStatus);
    }
    const paramSearch = searchParams.get("search");
    if (paramSearch !== null) {
      setSearch(paramSearch);
    }
    const paramIntern = searchParams.get("internId");
    if (paramIntern) {
      setInternFilter(paramIntern);
    }
    if (searchParams.get("overdue") === "true") {
      setOverdueOnly(true);
    }
    if (searchParams.get("new") === "1") {
      setEditingTask(null);
      setFormData({
        ...EMPTY_TASK_FORM,
        assignedTo: interns[0]?._id || "",
      });
      setTaskModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, interns]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const { data } = await apiClient.get("/tasks", {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== "All" ? statusFilter : undefined,
          priority: priorityFilter !== "All" ? priorityFilter : undefined,
          internId: internFilter !== "All" ? internFilter : undefined,
          overdue: overdueOnly ? "true" : undefined,
        },
      });
      const fetched = data.data || [];
      setTasks(fetched);
      setDetailTask((prev) =>
        prev ? fetched.find((t) => t._id === prev._id) || null : null
      );
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to load tasks");
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, internFilter, overdueOnly]);

  useEffect(() => {
    loadInterns();
  }, [loadInterns]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTasks();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setFormData({
      ...EMPTY_TASK_FORM,
      assignedTo: interns[0]?._id || "",
    });
    setTaskModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title || "",
      description: task.description || "",
      assignedTo: task.assignedTo?._id || "",
      priority: task.priority || "Medium",
      status: task.status || "Pending",
      deadline: toDateInputValue(task.deadline),
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!formData.assignedTo) {
      toast.error("Please select an intern to assign this task");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        assignedTo: formData.assignedTo,
        priority: formData.priority,
        status: formData.status,
        deadline: formData.deadline,
      };

      if (editingTask) {
        await apiClient.put(`/tasks/${editingTask._id}`, payload);
        toast.success("Task updated");
      } else {
        await apiClient.post("/tasks", payload);
        toast.success("Task assigned");
      }
      setTaskModalOpen(false);
      loadTasks();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save task"));
    } finally {
      setSaving(false);
    }
  };

  const handleInlineStatusChange = async (taskId, newStatus) => {
    const target = tasks.find((t) => t._id === taskId);
    if (!target || target.status === newStatus) return;

    const prevStatus = target.status;
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
    );
    setDetailTask((prev) =>
      prev && prev._id === taskId ? { ...prev, status: newStatus } : prev
    );

    try {
      const { data } = await apiClient.patch(`/tasks/${taskId}/status`, {
        status: newStatus,
      });
      const updated = data.data;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      setDetailTask((prev) => (prev && prev._id === taskId ? updated : prev));
      toast.success(`Moved to ${newStatus}`);
    } catch (error) {
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: prevStatus } : t))
      );
      setDetailTask((prev) =>
        prev && prev._id === taskId ? { ...prev, status: prevStatus } : prev
      );
      toast.error(getApiErrorMessage(error, "Failed to update status"));
    }
  };

  const handleDropOnColumn = async (columnStatus) => {
    setDragOverColumn(null);
    if (!draggedTaskId) return;
    const taskId = draggedTaskId;
    setDraggedTaskId(null);
    await handleInlineStatusChange(taskId, columnStatus);
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/tasks/${deleteTarget._id}`);
      toast.success("Task deleted");
      setDeleteTarget(null);
      if (detailTask?._id === deleteTarget._id) {
        setDetailTask(null);
      }
      loadTasks();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to delete task"));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (tasks.length === 0) {
      toast.error("No tasks to export");
      return;
    }
    const headers = [
      "Title",
      "Assignee",
      "Department",
      "Priority",
      "Status",
      "Deadline",
      "Review Status",
      "Reviewed in Meeting",
    ];
    const rows = tasks.map((t) => [
      t.title,
      t.assignedTo?.name || "",
      t.assignedTo?.department || "",
      t.priority,
      t.status,
      formatDate(t.deadline),
      t.submission?.reviewStatus || "Not Submitted",
      t.submission?.reviewedInMeeting ? "Yes" : "No",
    ]);
    downloadCsv("qubenix-tasks.csv", headers, rows);
    toast.success(`Exported ${tasks.length} tasks`);
  };

  return (
    <AppShell
      title="Tasks"
      subtitle="Assign deliverables, drag across pipeline stages, and inspect activity logs"
      headerAction={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
          <Button size="sm" onClick={openCreateModal} disabled={interns.length === 0}>
            <Plus className="h-3.5 w-3.5" />
            Assign Task
          </Button>
        </div>
      }
    >
      <div className="space-y-4 animate-fade-in">
        {/* Controls & Filters */}
        <div className="qubenix-card p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <Select
              size="sm"
              className="min-w-[165px]"
              value={internFilter}
              onChange={setInternFilter}
              options={[
                { value: "All", label: "All Interns" },
                ...interns.map((intern) => ({
                  value: intern._id,
                  label: intern.name,
                  sublabel: shortDepartment(intern.department),
                })),
              ]}
            />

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

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setOverdueOnly((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                overdueOnly
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : "bg-white text-[#52525B] border-[#E4E4E7] hover:bg-zinc-50"
              }`}
            >
              Overdue Only
            </button>

            <div className="flex items-center gap-0.5 bg-zinc-100 p-1 rounded-lg border border-[#E4E4E7]">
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

            {/* Table / Kanban Toggle */}
            <div className="flex items-center gap-0.5 bg-zinc-100 p-1 rounded-lg border border-[#E4E4E7]">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-[#09090B] shadow-2xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("kanban")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === "kanban"
                    ? "bg-white text-[#09090B] shadow-2xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Kanban
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="qubenix-card p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : fetchError ? (
          <EmptyState
            icon={AlertCircle}
            title="Unable to load tasks"
            description={fetchError}
            action={
              <Button size="sm" onClick={loadTasks}>
                Retry
              </Button>
            }
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks found"
            description="Reset your filters or assign a new deliverable."
            action={
              <div className="flex items-center gap-2">
                {(search ||
                  statusFilter !== "All" ||
                  priorityFilter !== "All" ||
                  internFilter !== "All" ||
                  overdueOnly) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("All");
                      setPriorityFilter("All");
                      setInternFilter("All");
                      setOverdueOnly(false);
                    }}
                  >
                    Reset Filters
                  </Button>
                )}
                <Button size="sm" onClick={openCreateModal} disabled={interns.length === 0}>
                  <Plus className="h-3.5 w-3.5" />
                  Assign Task
                </Button>
              </div>
            }
          />
        ) : viewMode === "table" ? (
          <div className="qubenix-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E4E7] bg-zinc-50/70">
                    <th className="py-3 px-4 text-[11px] font-medium text-[#71717A] min-w-[260px]">
                      Task
                    </th>
                    <th className="py-3 px-4 text-[11px] font-medium text-[#71717A] min-w-[175px]">
                      Assignee
                    </th>
                    <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                      Priority
                    </th>
                    <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                      Deadline
                    </th>
                    <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                      Status
                    </th>
                    <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                      Review
                    </th>
                    <th className="py-3 px-4 text-right text-[11px] font-medium text-[#71717A]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {tasks.map((task) => {
                    const deadlineMeta = getDeadlineMeta(task.deadline, task.status);
                    return (
                      <tr
                        key={task._id}
                        onClick={() => setDetailTask(task)}
                        className="hover:bg-zinc-50/80 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 max-w-[320px]">
                          <p className="text-xs font-semibold text-[#09090B] line-clamp-2 leading-snug">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-[#71717A] line-clamp-1 mt-0.5">
                            {task.description}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-7 w-7 rounded-md bg-zinc-100 border border-[#E4E4E7] text-[#09090B] text-[10px] font-medium flex items-center justify-center shrink-0 font-mono-code">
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
                        </td>
                        <td className="py-3 px-4">
                          <Badge>{task.priority}</Badge>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-xs text-[#09090B] tabular-nums whitespace-nowrap">
                            {formatDate(task.deadline)}
                          </p>
                          <Badge tone={deadlineMeta.tone} className="mt-1">
                            {deadlineMeta.label}
                          </Badge>
                        </td>
                        <td
                          className="py-3 px-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Select
                            size="sm"
                            className="w-32"
                            value={task.status}
                            onChange={(val) => handleInlineStatusChange(task._id, val)}
                            options={TASK_STATUSES}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col items-start gap-1">
                            <Badge dot>{task.submission?.reviewStatus || "Not Submitted"}</Badge>
                            {task.submission?.reviewedInMeeting && (
                              <span className="text-[10px] text-[#2563EB] inline-flex items-center gap-1 font-medium">
                                <Video className="h-3 w-3" /> In Meeting
                              </span>
                            )}
                          </div>
                        </td>
                        <td
                          className="py-3 px-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1">
                            {task.submission?.isSubmitted && (
                              <button
                                type="button"
                                onClick={() => setReviewTask(task)}
                                className="p-1.5 rounded-md text-[#2563EB] hover:bg-blue-50 transition-colors cursor-pointer"
                                title="Async submission review"
                              >
                                <FileCheck2 className="h-4 w-4" />
                              </button>
                            )}
                            {task.status !== "Completed" && (
                              <button
                                type="button"
                                onClick={() => setMeetingTask(task)}
                                className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                                title="Review in Meeting"
                              >
                                <Video className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              className="p-1.5 rounded-md text-[#71717A] hover:text-[#09090B] hover:bg-zinc-100 transition-colors cursor-pointer"
                              title="Edit task"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task)}
                              className="p-1.5 rounded-md text-[#71717A] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Delete task"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Drag-and-Drop Kanban View */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {TASK_STATUSES.map((columnStatus) => {
              const columnTasks = tasks.filter((t) => t.status === columnStatus);
              const isDropTarget = dragOverColumn === columnStatus;
              return (
                <div
                  key={columnStatus}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverColumn !== columnStatus) {
                      setDragOverColumn(columnStatus);
                    }
                  }}
                  onDragLeave={() => setDragOverColumn(null)}
                  onDrop={() => handleDropOnColumn(columnStatus)}
                  className={`rounded-xl p-3.5 space-y-3 border transition-colors min-h-[340px] ${
                    isDropTarget
                      ? "bg-blue-50/40 border-[#2563EB]/50 ring-2 ring-[#2563EB]/15"
                      : "bg-zinc-100/70 border-[#E4E4E7]"
                  }`}
                >
                  <div className="flex items-center justify-between px-1">
                    <Badge dot>{columnStatus}</Badge>
                    <span className="text-xs font-medium text-[#71717A] tabular-nums">
                      {columnTasks.length}
                    </span>
                  </div>

                  {columnTasks.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#71717A] border border-dashed border-zinc-300 rounded-lg bg-white/60">
                      Drop tasks here for {columnStatus}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {columnTasks.map((task) => {
                        const deadlineMeta = getDeadlineMeta(task.deadline, task.status);
                        return (
                          <div
                            key={task._id}
                            draggable
                            onDragStart={() => setDraggedTaskId(task._id)}
                            onDragEnd={() => {
                              setDraggedTaskId(null);
                              setDragOverColumn(null);
                            }}
                            onClick={() => setDetailTask(task)}
                            className={`qubenix-card qubenix-card-hover p-3.5 space-y-2.5 cursor-pointer ${
                              draggedTaskId === task._id ? "opacity-50" : ""
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <GripVertical className="h-3.5 w-3.5 text-zinc-400 cursor-grab" />
                                <Badge>{task.priority}</Badge>
                              </div>
                              <Badge tone={deadlineMeta.tone}>{deadlineMeta.label}</Badge>
                            </div>

                            <div>
                              <h3 className="text-xs font-semibold text-[#09090B] line-clamp-2 leading-snug">
                                {task.title}
                              </h3>
                              <p className="text-[11px] text-[#71717A] line-clamp-1 mt-1">
                                {task.description}
                              </p>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[#52525B] pt-2 border-t border-zinc-100">
                              <span className="font-medium truncate">
                                {task.assignedTo?.name}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums text-[#71717A]">
                                <Calendar className="h-3 w-3" />
                                {formatDate(task.deadline)}
                              </span>
                            </div>

                            <div
                              className="flex items-center justify-between gap-2 pt-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Select
                                size="xs"
                                className="w-28"
                                value={task.status}
                                onChange={(val) => handleInlineStatusChange(task._id, val)}
                                options={TASK_STATUSES}
                              />
                              <div className="flex items-center gap-1">
                                {task.submission?.isSubmitted && (
                                  <Button
                                    size="xs"
                                    variant="secondary"
                                    onClick={() => setReviewTask(task)}
                                  >
                                    Review
                                  </Button>
                                )}
                                {task.status !== "Completed" && (
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => setMeetingTask(task)}
                                    title="Review in Meeting"
                                  >
                                    <Video className="h-3.5 w-3.5 text-emerald-600" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? "Edit Task" : "Assign New Task"}
        subtitle="Define task deliverables, assignee, priority, and target deadline"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#09090B] mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Build Webhook Retry Worker"
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#09090B] mb-1">
              Description &amp; Acceptance Criteria *
            </label>
            <textarea
              rows={3}
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Outline technical goals, expected endpoints, or design specs..."
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Assign to Intern *
              </label>
              <Select
                value={formData.assignedTo}
                onChange={(val) => setFormData({ ...formData, assignedTo: val })}
                placeholder="Select intern..."
                options={interns.map((intern) => ({
                  value: intern._id,
                  label: intern.name,
                  sublabel: shortDepartment(intern.department),
                }))}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Deadline *
              </label>
              <input
                type="date"
                required
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Priority *
              </label>
              <Select
                value={formData.priority}
                onChange={(val) => setFormData({ ...formData, priority: val })}
                options={TASK_PRIORITIES}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Status
              </label>
              <Select
                value={formData.status}
                onChange={(val) => setFormData({ ...formData, status: val })}
                options={TASK_STATUSES}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button variant="secondary" onClick={() => setTaskModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTask ? "Update Task" : "Assign Task"}
            </Button>
          </div>
        </form>
      </Modal>

      <TaskDetailDrawer
        task={detailTask}
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        role="admin"
        onStatusChange={handleInlineStatusChange}
        onEdit={(t) => {
          setDetailTask(null);
          openEditModal(t);
        }}
        onDelete={(t) => setDeleteTarget(t)}
        onReview={(t) => setReviewTask(t)}
        onMeetingReview={(t) => setMeetingTask(t)}
      />

      <SubmissionReviewModal
        task={reviewTask}
        open={Boolean(reviewTask)}
        onClose={() => setReviewTask(null)}
        onReviewed={loadTasks}
      />

      <MeetingReviewModal
        task={meetingTask}
        open={Boolean(meetingTask)}
        onClose={() => setMeetingTask(null)}
        onReviewed={loadTasks}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        loading={deleting}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
      />
    </AppShell>
  );
}
