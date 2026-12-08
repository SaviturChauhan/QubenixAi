import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Calendar,
  Copy,
  Check,
  Users,
  KeyRound,
  Download,
  AlertCircle,
} from "lucide-react";
import AppShell from "../../components/layout/AppShell";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import Drawer from "../../components/ui/Drawer";
import Select from "../../components/ui/Select";
import ConfirmModal from "../../components/ui/ConfirmModal";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonBlock } from "../../components/ui/Skeleton";
import apiClient, { getApiErrorMessage } from "../../api/client";
import {
  DEPARTMENTS,
  INTERN_STATUSES,
  downloadCsv,
  formatDate,
  getInitials,
  shortDepartment,
  toDateInputValue,
} from "../../utils/formatters";
import toast from "react-hot-toast";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  department: DEPARTMENTS[0],
  joiningDate: toDateInputValue(new Date()),
  status: "Active",
  skillsText: "",
  githubUsername: "",
  bio: "",
  password: "",
};

export default function InternsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [interns, setInterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modal & Drawer state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingIntern, setEditingIntern] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedCred, setCopiedCred] = useState(false);

  const [drawerIntern, setDrawerIntern] = useState(null);
  const [drawerTasks, setDrawerTasks] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get("search");
    if (paramSearch !== null) {
      setSearch(paramSearch);
    }
    if (searchParams.get("new") === "1") {
      setEditingIntern(null);
      setFormData(EMPTY_FORM);
      setFormModalOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadInterns = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const { data } = await apiClient.get("/interns", {
        params: {
          search: search.trim() || undefined,
          department: departmentFilter !== "All" ? departmentFilter : undefined,
          status: statusFilter !== "All" ? statusFilter : undefined,
        },
      });
      setInterns(data.data || []);
    } catch (error) {
      const msg = getApiErrorMessage(error, "Failed to load interns");
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInterns();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadInterns]);

  const openCreateModal = () => {
    setEditingIntern(null);
    setFormData(EMPTY_FORM);
    setFormModalOpen(true);
  };

  const openEditModal = (intern) => {
    setEditingIntern(intern);
    setFormData({
      name: intern.name || "",
      email: intern.email || "",
      phone: intern.phone || "",
      department: intern.department || DEPARTMENTS[0],
      joiningDate: toDateInputValue(intern.joiningDate),
      status: intern.status || "Active",
      skillsText: (intern.skills || []).join(", "),
      githubUsername: intern.githubUsername || "",
      bio: intern.bio || "",
      password: "",
    });
    setFormModalOpen(true);
  };

  const handleSaveIntern = async (e) => {
    e.preventDefault();
    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      department: formData.department,
      joiningDate: formData.joiningDate,
      status: formData.status,
      githubUsername: formData.githubUsername.trim(),
      bio: formData.bio.trim(),
      skills: formData.skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    if (!editingIntern && formData.password.trim()) {
      payload.password = formData.password.trim();
    }

    setSaving(true);
    try {
      if (editingIntern) {
        await apiClient.put(`/interns/${editingIntern._id}`, payload);
        toast.success("Intern profile updated");
      } else {
        const { data } = await apiClient.post("/interns", payload);
        const tempPwd = data.data?.temporaryPassword;
        toast.success("Intern onboarded");
        if (tempPwd) {
          setCreatedCredentials({
            name: payload.name,
            email: payload.email,
            password: tempPwd,
          });
          setCopiedCred(false);
        }
      }
      setFormModalOpen(false);
      loadInterns();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save intern"));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (intern, newStatus) => {
    if (intern.status === newStatus) return;
    const prevStatus = intern.status;
    setInterns((prev) =>
      prev.map((item) =>
        item._id === intern._id ? { ...item, status: newStatus } : item
      )
    );
    try {
      await apiClient.put(`/interns/${intern._id}`, { status: newStatus });
      toast.success(`${intern.name} marked ${newStatus}`);
    } catch (error) {
      setInterns((prev) =>
        prev.map((item) =>
          item._id === intern._id ? { ...item, status: prevStatus } : item
        )
      );
      toast.error(getApiErrorMessage(error, "Failed to update status"));
    }
  };

  const openProfileDrawer = async (intern) => {
    setDrawerIntern(intern);
    setDrawerLoading(true);
    try {
      const { data } = await apiClient.get(`/interns/${intern._id}`);
      setDrawerIntern(data.data.intern);
      setDrawerTasks(data.data.tasks || []);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to load intern details"));
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleDeleteIntern = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/interns/${deleteTarget._id}`);
      toast.success("Intern record and assigned tasks deleted");
      setDeleteTarget(null);
      if (drawerIntern?._id === deleteTarget._id) {
        setDrawerIntern(null);
      }
      loadInterns();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to delete intern"));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    if (interns.length === 0) {
      toast.error("No interns to export");
      return;
    }
    const headers = [
      "Name",
      "Email",
      "Phone",
      "Department",
      "Joining Date",
      "Status",
      "Assigned Tasks",
      "Completed Tasks",
      "Skills",
    ];
    const rows = interns.map((i) => [
      i.name,
      i.email,
      i.phone,
      i.department,
      formatDate(i.joiningDate),
      i.status,
      i.assignedCount ?? 0,
      i.completedCount ?? 0,
      (i.skills || []).join("; "),
    ]);
    downloadCsv("qubenix-interns.csv", headers, rows);
    toast.success(`Exported ${interns.length} intern records`);
  };

  const copyCredentials = () => {
    if (!createdCredentials) return;
    navigator.clipboard.writeText(
      `Email: ${createdCredentials.email}\nTemporary Password: ${createdCredentials.password}`
    );
    setCopiedCred(true);
    toast.success("Credentials copied");
    setTimeout(() => setCopiedCred(false), 2000);
  };

  return (
    <AppShell
      title="Intern Directory"
      subtitle="Manage cohort profiles, onboarding credentials, and active status"
      headerAction={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleExportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export CSV</span>
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" />
            Add Intern
          </Button>
        </div>
      }
    >
      <div className="space-y-4 animate-fade-in">
        {/* Filter Bar */}
        <div className="qubenix-card p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, department, or skill..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[#E4E4E7] bg-white text-[#09090B] placeholder:text-[#71717A]/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              size="sm"
              className="min-w-[180px]"
              value={departmentFilter}
              onChange={setDepartmentFilter}
              options={[
                { value: "All", label: "All Departments" },
                ...DEPARTMENTS.map((dept) => ({ value: dept, label: dept })),
              ]}
            />

            <div className="flex items-center gap-0.5 bg-zinc-100 p-1 rounded-lg border border-[#E4E4E7]">
              {["All", ...INTERN_STATUSES].map((status) => (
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
        </div>

        {/* Table / Cards */}
        {loading ? (
          <div className="qubenix-card p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonBlock key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : fetchError ? (
          <EmptyState
            icon={AlertCircle}
            title="Unable to load interns"
            description={fetchError}
            action={
              <Button size="sm" onClick={loadInterns}>
                Retry
              </Button>
            }
          />
        ) : interns.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No interns match your filters"
            description="Reset filters or onboard a new intern into Qubenix AI."
            action={
              <div className="flex items-center gap-2">
                {(search || departmentFilter !== "All" || statusFilter !== "All") && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setDepartmentFilter("All");
                      setStatusFilter("All");
                    }}
                  >
                    Reset Filters
                  </Button>
                )}
                <Button size="sm" onClick={openCreateModal}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Intern
                </Button>
              </div>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block qubenix-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E4E7] bg-zinc-50/70">
                      <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                        Intern
                      </th>
                      <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                        Department
                      </th>
                      <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                        Phone
                      </th>
                      <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                        Joined
                      </th>
                      <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                        Status
                      </th>
                      <th className="py-3 px-4 text-[11px] font-medium text-[#71717A]">
                        Tasks
                      </th>
                      <th className="py-3 px-4 text-right text-[11px] font-medium text-[#71717A]">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {interns.map((intern) => {
                      const pct =
                        intern.assignedCount > 0
                          ? Math.round((intern.completedCount / intern.assignedCount) * 100)
                          : 0;
                      return (
                        <tr
                          key={intern._id}
                          className="hover:bg-zinc-50/80 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="h-8 w-8 rounded-md bg-zinc-100 border border-[#E4E4E7] text-[#09090B] font-medium text-xs flex items-center justify-center shrink-0 font-mono-code">
                                {getInitials(intern.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#09090B] truncate">
                                  {intern.name}
                                </p>
                                <p className="text-[11px] text-[#71717A] truncate">
                                  {intern.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-xs text-[#52525B] whitespace-nowrap">
                              {shortDepartment(intern.department)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                            {intern.phone}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                            {formatDate(intern.joiningDate)}
                          </td>
                          <td className="py-3 px-4">
                            <Select
                              size="xs"
                              className="w-28"
                              value={intern.status}
                              onChange={(val) => handleQuickStatusChange(intern, val)}
                              options={INTERN_STATUSES}
                            />
                          </td>
                          <td className="py-3 px-4 w-32">
                            <div className="flex items-center justify-between text-[11px] text-[#52525B] mb-1 tabular-nums">
                              <span>
                                {intern.completedCount}/{intern.assignedCount}
                              </span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#18181B] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openProfileDrawer(intern)}
                                className="p-1.5 rounded-md text-[#71717A] hover:text-[#2563EB] hover:bg-blue-50 transition-colors cursor-pointer"
                                title="View profile"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(intern)}
                                className="p-1.5 rounded-md text-[#71717A] hover:text-[#09090B] hover:bg-zinc-100 transition-colors cursor-pointer"
                                title="Edit intern"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(intern)}
                                className="p-1.5 rounded-md text-[#71717A] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Delete intern"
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

            {/* Mobile Card View */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {interns.map((intern) => (
                <div key={intern._id} className="qubenix-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-md bg-zinc-100 border border-[#E4E4E7] text-[#09090B] font-medium text-xs flex items-center justify-center font-mono-code shrink-0">
                        {getInitials(intern.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#09090B] truncate">
                          {intern.name}
                        </p>
                        <p className="text-xs text-[#71717A] truncate">{intern.email}</p>
                      </div>
                    </div>
                    <Select
                      size="xs"
                      className="w-28 shrink-0"
                      value={intern.status}
                      onChange={(val) => handleQuickStatusChange(intern, val)}
                      options={INTERN_STATUSES}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B]">
                    <span>{shortDepartment(intern.department)}</span>
                    <span>·</span>
                    <span className="tabular-nums">{intern.phone}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                    <span className="text-xs text-[#71717A] tabular-nums">
                      Tasks: {intern.completedCount}/{intern.assignedCount} done
                    </span>
                    <div className="flex items-center gap-1">
                      <Button size="xs" variant="secondary" onClick={() => openProfileDrawer(intern)}>
                        Profile
                      </Button>
                      <Button size="xs" variant="ghost" onClick={() => openEditModal(intern)}>
                        Edit
                      </Button>
                      <Button size="xs" variant="ghost" onClick={() => setDeleteTarget(intern)}>
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Intern Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingIntern ? "Update Intern Profile" : "Onboard New Intern"}
        subtitle={
          editingIntern
            ? "Changes sync automatically with their login account"
            : "Creates an intern profile and linked login credentials"
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveIntern} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Devansh Kulkarni"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Work Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="name@qubenixai.com"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98230 41890"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Department *
              </label>
              <Select
                value={formData.department}
                onChange={(val) => setFormData({ ...formData, department: val })}
                options={DEPARTMENTS}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Joining Date *
              </label>
              <input
                type="date"
                required
                value={formData.joiningDate}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Status *
              </label>
              <Select
                value={formData.status}
                onChange={(val) => setFormData({ ...formData, status: val })}
                options={INTERN_STATUSES}
              />
            </div>
          </div>

          {!editingIntern && (
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Initial Password (optional — auto-generated if left blank)
              </label>
              <input
                type="text"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Minimum 8 characters, or leave blank"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                Skills (comma-separated)
              </label>
              <input
                type="text"
                value={formData.skillsText}
                onChange={(e) => setFormData({ ...formData, skillsText: e.target.value })}
                placeholder="React, Node.js, Python"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#09090B] mb-1">
                GitHub Username
              </label>
              <input
                type="text"
                value={formData.githubUsername}
                onChange={(e) =>
                  setFormData({ ...formData, githubUsername: e.target.value })
                }
                placeholder="e.g. devansh-kulkarni"
                className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#09090B] mb-1">
              Role Notes
            </label>
            <textarea
              rows={2}
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              placeholder="Brief focus area during the internship..."
              className="w-full rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E4E7]">
            <Button variant="secondary" onClick={() => setFormModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingIntern ? "Save Changes" : "Create Intern"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Intern Account Created Confirmation Modal */}
      <Modal
        open={Boolean(createdCredentials)}
        onClose={() => setCreatedCredentials(null)}
        title="Intern Account Created"
        subtitle="Share these sign-in credentials with the intern"
        maxWidth="max-w-md"
      >
        {createdCredentials && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-lg bg-zinc-50 border border-[#E4E4E7] space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#09090B]">
                <KeyRound className="h-4 w-4 text-[#2563EB]" />
                {createdCredentials.name}
              </div>
              <div className="text-xs text-[#52525B] space-y-1 font-mono-code">
                <p>Email: {createdCredentials.email}</p>
                <p>Password: {createdCredentials.password}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" onClick={copyCredentials}>
                {copiedCred ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Credentials
                  </>
                )}
              </Button>
              <Button onClick={() => setCreatedCredentials(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Profile Slide-Over Drawer */}
      <Drawer
        open={Boolean(drawerIntern)}
        onClose={() => setDrawerIntern(null)}
        title={drawerIntern?.name || "Intern Profile"}
        subtitle={drawerIntern?.department}
      >
        {drawerIntern && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-zinc-50 border border-[#E4E4E7]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-[#18181B] text-white font-semibold text-xs flex items-center justify-center font-mono-code">
                  {getInitials(drawerIntern.name)}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#09090B]">
                    {drawerIntern.name}
                  </h3>
                  <p className="text-xs text-[#71717A]">{drawerIntern.department}</p>
                </div>
              </div>
              <Badge dot>{drawerIntern.status}</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg border border-[#E4E4E7] flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#71717A]" />
                <span className="text-[#09090B] truncate">{drawerIntern.email}</span>
              </div>
              <div className="p-3 rounded-lg border border-[#E4E4E7] flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#71717A]" />
                <span className="text-[#09090B] tabular-nums">{drawerIntern.phone}</span>
              </div>
              <div className="p-3 rounded-lg border border-[#E4E4E7] flex items-center gap-2 sm:col-span-2">
                <Calendar className="h-3.5 w-3.5 text-[#71717A]" />
                <span className="text-[#09090B] tabular-nums">
                  Joined {formatDate(drawerIntern.joiningDate)}
                  {drawerIntern.githubUsername
                    ? ` · github.com/${drawerIntern.githubUsername}`
                    : ""}
                </span>
              </div>
            </div>

            {drawerIntern.bio && (
              <div>
                <p className="text-xs font-semibold text-[#09090B] mb-1">Focus</p>
                <p className="text-xs text-[#52525B] leading-relaxed">{drawerIntern.bio}</p>
              </div>
            )}

            {drawerIntern.skills?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[#09090B] mb-2">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {drawerIntern.skills.map((skill) => (
                    <Badge key={skill} tone="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-semibold text-[#09090B] tabular-nums">
                  Assigned Tasks ({drawerTasks.length})
                </p>
                <Link
                  to={`/admin/tasks?internId=${drawerIntern._id}`}
                  onClick={() => setDrawerIntern(null)}
                  className="text-xs font-medium text-[#2563EB] hover:underline"
                >
                  Open in Tasks →
                </Link>
              </div>

              {drawerLoading ? (
                <div className="space-y-2">
                  <SkeletonBlock className="h-16 w-full" />
                  <SkeletonBlock className="h-16 w-full" />
                </div>
              ) : drawerTasks.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#71717A] border border-dashed border-[#E4E4E7] rounded-lg">
                  No tasks assigned to this intern yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {drawerTasks.map((task) => (
                    <div
                      key={task._id}
                      onClick={() => {
                        setDrawerIntern(null);
                        navigate(`/admin/tasks?search=${encodeURIComponent(task.title)}`);
                      }}
                      className="p-3 rounded-lg border border-[#E4E4E7] bg-white hover:bg-zinc-50 transition-colors space-y-2 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-[#09090B]">{task.title}</p>
                        <Badge dot>{task.status}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#71717A] tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <Badge>{task.priority}</Badge>
                          {task.submission?.isSubmitted && (
                            <Badge>{task.submission.reviewStatus}</Badge>
                          )}
                        </div>
                        <span>Due {formatDate(task.deadline)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* Delete Confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteIntern}
        loading={deleting}
        title="Delete Intern Record"
        message={`Are you sure you want to delete ${deleteTarget?.name}? This will permanently remove their intern profile, login account, and ${deleteTarget?.assignedCount ?? 0} assigned task${deleteTarget?.assignedCount === 1 ? "" : "s"}.`}
      />
    </AppShell>
  );
}
