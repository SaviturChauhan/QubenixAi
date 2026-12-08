import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  ListChecks,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertCircle,
  FileCheck2,
  CalendarClock,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import AppShell from "../../components/layout/AppShell";
import StatCard from "../../components/ui/StatCard";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { DashboardSkeleton } from "../../components/ui/Skeleton";
import EmptyState from "../../components/ui/EmptyState";
import SubmissionReviewModal from "../../components/modals/SubmissionReviewModal";
import MeetingReviewModal from "../../components/modals/MeetingReviewModal";
import TaskDetailDrawer from "../../components/modals/TaskDetailDrawer";
import apiClient, { getApiErrorMessage } from "../../api/client";
import { formatDate, getDeadlineMeta, shortDepartment } from "../../utils/formatters";
import toast from "react-hot-toast";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewTask, setReviewTask] = useState(null);
  const [meetingTask, setMeetingTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await apiClient.get("/dashboard/stats");
      setStats(data.data);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to load dashboard statistics"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const deptChartData = (stats?.internsByDepartment || []).map((d) => ({
    ...d,
    shortDept: shortDepartment(d.department),
    inactiveCount:
      d.inactiveCount !== undefined ? d.inactiveCount : Math.max(0, d.count - d.activeCount),
  }));

  return (
    <AppShell
      title="Overview"
      subtitle="Cohort activity, task pipeline, and pending submission reviews"
      headerAction={
        <Link to="/admin/tasks?new=1">
          <Button size="sm">
            Assign Task
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : !stats ? (
        <EmptyState
          icon={AlertCircle}
          title="Unable to load overview"
          description="The API server may be starting up. Retry to fetch live metrics."
          action={
            <Button size="sm" onClick={loadStats}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className="space-y-5 animate-fade-in">
          {/* 5-Card KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <StatCard
              label="Total Interns"
              value={stats.totalInterns}
              subtext="Registered cohort"
              icon={Users}
            />
            <StatCard
              label="Active Interns"
              value={stats.activeInterns}
              subtext={
                stats.totalInterns > 0
                  ? `${Math.round((stats.activeInterns / stats.totalInterns) * 100)}% active`
                  : "0% active"
              }
              icon={UserCheck}
            />
            <StatCard
              label="Assigned Tasks"
              value={stats.totalTasks}
              subtext={`${stats.inProgressTasks} in progress`}
              icon={ListChecks}
            />
            <StatCard
              label="Completed Tasks"
              value={stats.completedTasks}
              subtext={
                stats.totalTasks > 0
                  ? `${Math.round((stats.completedTasks / stats.totalTasks) * 100)}% done`
                  : "0% done"
              }
              icon={CheckCircle2}
            />
            <StatCard
              label="Pending Tasks"
              value={stats.pendingTasks}
              subtext={`${stats.overdueTasks} overdue • ${stats.pendingReviewsCount} in review`}
              icon={Clock}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left Card: Task Pipeline */}
            <div className="qubenix-card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#09090B]">Task Pipeline</h2>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    Click a segment to filter tasks by status
                  </p>
                </div>
                <span className="text-xs font-medium text-[#52525B] tabular-nums">
                  {stats.totalTasks} total
                </span>
              </div>

              {stats.totalTasks === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-[#71717A]">
                  No tasks assigned yet
                </div>
              ) : (
                <>
                  {/* Compact Segmented Horizontal Bar */}
                  <div className="h-2.5 w-full rounded-full bg-zinc-100 overflow-hidden flex">
                    {stats.tasksByStatus.map((seg) => {
                      const pct = (seg.value / stats.totalTasks) * 100;
                      if (pct <= 0) return null;
                      return (
                        <button
                          key={seg.name}
                          type="button"
                          onClick={() =>
                            navigate(`/admin/tasks?status=${encodeURIComponent(seg.name)}`)
                          }
                          style={{ width: `${pct}%`, backgroundColor: seg.color }}
                          title={`${seg.name}: ${seg.value}`}
                          className="h-full hover:opacity-85 transition-opacity cursor-pointer"
                        />
                      );
                    })}
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-full sm:w-1/2 h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={stats.tasksByStatus}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={74}
                            paddingAngle={2}
                            onClick={(entry) => {
                              if (entry?.name) {
                                navigate(
                                  `/admin/tasks?status=${encodeURIComponent(entry.name)}`
                                );
                              }
                            }}
                            style={{ cursor: "pointer" }}
                          >
                            {stats.tasksByStatus.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              borderRadius: "8px",
                              border: "1px solid #E4E4E7",
                              fontSize: "12px",
                              fontVariantNumeric: "tabular-nums",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="w-full sm:w-1/2 space-y-2">
                      {stats.tasksByStatus.map((item) => (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() =>
                            navigate(`/admin/tasks?status=${encodeURIComponent(item.name)}`)
                          }
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 hover:bg-zinc-100 border border-[#E4E4E7] transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2 text-xs font-medium text-[#09090B]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}
                          </span>
                          <span className="text-xs font-semibold text-[#09090B] tabular-nums">
                            {item.value}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right Card: Horizontal Stacked Department Breakdown */}
            <div className="qubenix-card p-5 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#09090B]">
                    Interns by Department
                  </h2>
                  <p className="text-xs text-[#71717A] mt-0.5">
                    Active vs inactive distribution across teams
                  </p>
                </div>
                <Link
                  to="/admin/interns"
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  View Directory
                </Link>
              </div>

              {deptChartData.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-[#71717A]">
                  No interns registered yet
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={deptChartData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#F4F4F5"
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#71717A" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="shortDept"
                        width={88}
                        tick={{ fontSize: 11, fill: "#09090B" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #E4E4E7",
                          fontSize: "12px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      />
                      <Bar
                        dataKey="activeCount"
                        name="Active"
                        stackId="dept"
                        fill="#10B981"
                        radius={[0, 0, 0, 0]}
                        barSize={18}
                      />
                      <Bar
                        dataKey="inactiveCount"
                        name="Inactive"
                        stackId="dept"
                        fill="#D4D4D8"
                        radius={[0, 4, 4, 0]}
                        barSize={18}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Panels: Matching min-h-[300px] */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Awaiting Review */}
            <div className="qubenix-card p-5 min-h-[300px] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-[#52525B]" />
                    <h2 className="text-sm font-semibold text-[#09090B]">
                      Awaiting Review
                    </h2>
                  </div>
                  <Link
                    to="/admin/submissions"
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    All Submissions
                  </Link>
                </div>

                {stats.recentSubmissions.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#71717A] border border-dashed border-[#E4E4E7] rounded-lg">
                    All submitted deliverables have been reviewed.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100 border border-[#E4E4E7] rounded-lg">
                    {stats.recentSubmissions.map((task) => (
                      <div
                        key={task._id}
                        onClick={() => setDetailTask(task)}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-zinc-50 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#09090B] truncate">
                            {task.title}
                          </p>
                          <p className="text-[11px] text-[#71717A] mt-0.5 truncate tabular-nums">
                            {task.assignedTo?.name} · {shortDepartment(task.assignedTo?.department)} ·{" "}
                            {formatDate(task.submission?.submittedAt)}
                          </p>
                        </div>
                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => setReviewTask(task)}
                          >
                            Review
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => setMeetingTask(task)}
                          >
                            Sync
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-[#71717A] tabular-nums">
                <span>
                  {stats.pendingReviewsCount === 0
                    ? "All caught up — 0 submissions awaiting review"
                    : `${stats.pendingReviewsCount} submission${stats.pendingReviewsCount === 1 ? "" : "s"} awaiting review`}
                </span>
                <Link
                  to="/admin/submissions"
                  className="font-medium text-[#09090B] hover:text-[#2563EB] inline-flex items-center gap-1"
                >
                  Open Review Center <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Upcoming Deadlines */}
            <div className="qubenix-card p-5 min-h-[300px] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-[#52525B]" />
                    <h2 className="text-sm font-semibold text-[#09090B]">
                      Upcoming Deadlines
                    </h2>
                  </div>
                  <Link
                    to="/admin/tasks"
                    className="text-xs font-medium text-[#2563EB] hover:underline"
                  >
                    Open Board
                  </Link>
                </div>

                {stats.upcomingDeadlines.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#71717A] border border-dashed border-[#E4E4E7] rounded-lg">
                    No active deadlines pending.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100 border border-[#E4E4E7] rounded-lg">
                    {stats.upcomingDeadlines.map((task) => {
                      const deadlineMeta = getDeadlineMeta(task.deadline, task.status);
                      return (
                        <div
                          key={task._id}
                          onClick={() => navigate(`/admin/tasks?search=${encodeURIComponent(task.title)}`)}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-zinc-50 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#09090B] truncate">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-[#71717A] mt-0.5 truncate tabular-nums">
                              {task.assignedTo?.name} · Due {formatDate(task.deadline)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge>{task.priority}</Badge>
                            <Badge tone={deadlineMeta.tone}>{deadlineMeta.label}</Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-[11px] text-[#71717A] tabular-nums">
                {stats.overdueTasks > 0 ? (
                  <Link
                    to="/admin/tasks?overdue=true"
                    className="text-rose-600 hover:underline font-medium"
                  >
                    {stats.overdueTasks} overdue task{stats.overdueTasks === 1 ? "" : "s"} need attention
                  </Link>
                ) : (
                  <span>All active tasks are within deadline</span>
                )}
                <Link
                  to="/admin/tasks"
                  className="font-medium text-[#09090B] hover:text-[#2563EB] inline-flex items-center gap-1"
                >
                  Manage Tasks <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <SubmissionReviewModal
        task={reviewTask}
        open={Boolean(reviewTask)}
        onClose={() => setReviewTask(null)}
        onReviewed={loadStats}
      />

      <MeetingReviewModal
        task={meetingTask}
        open={Boolean(meetingTask)}
        onClose={() => setMeetingTask(null)}
        onReviewed={loadStats}
      />

      <TaskDetailDrawer
        task={detailTask}
        open={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        role="admin"
        onReview={(t) => {
          setDetailTask(null);
          setReviewTask(t);
        }}
        onMeetingReview={(t) => {
          setDetailTask(null);
          setMeetingTask(t);
        }}
      />
    </AppShell>
  );
}
