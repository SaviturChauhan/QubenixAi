import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  LayoutDashboard,
  Users,
  CheckSquare,
  FileCheck2,
  Briefcase,
  UserCircle,
  Plus,
  ArrowRight,
} from "lucide-react";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import Badge from "../ui/Badge";

export default function CommandPalette({ open, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState([]);
  const [interns, setInterns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }

    let cancelled = false;
    const loadQuickData = async () => {
      setLoading(true);
      try {
        const requests = [apiClient.get("/tasks")];
        if (isAdmin) requests.push(apiClient.get("/interns"));
        const results = await Promise.all(requests);
        if (!cancelled) {
          setTasks(results[0]?.data?.data || []);
          setInterns(isAdmin ? results[1]?.data?.data || [] : []);
        }
      } catch {
        // Keep navigation commands usable even if fetch fails
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadQuickData();
    return () => {
      cancelled = true;
    };
  }, [open, isAdmin]);

  const navActions = useMemo(() => {
    if (isAdmin) {
      return [
        { id: "nav-dash", label: "Go to Overview", path: "/admin/dashboard", icon: LayoutDashboard },
        { id: "nav-interns", label: "Go to Interns", path: "/admin/interns", icon: Users },
        { id: "nav-tasks", label: "Go to Tasks", path: "/admin/tasks", icon: CheckSquare },
        { id: "nav-subs", label: "Go to Submissions", path: "/admin/submissions", icon: FileCheck2 },
        { id: "act-intern", label: "Add New Intern", path: "/admin/interns?new=1", icon: Plus },
        { id: "act-task", label: "Assign New Task", path: "/admin/tasks?new=1", icon: Plus },
      ];
    }
    return [
      { id: "nav-my-tasks", label: "Go to My Tasks", path: "/intern/dashboard", icon: Briefcase },
      { id: "nav-my-subs", label: "Go to My Submissions", path: "/intern/submissions", icon: FileCheck2 },
      { id: "nav-profile", label: "Go to Profile & Security", path: "/intern/profile", icon: UserCircle },
    ];
  }, [isAdmin]);

  const q = query.trim().toLowerCase();

  const filteredNav = useMemo(
    () => navActions.filter((item) => item.label.toLowerCase().includes(q)),
    [navActions, q]
  );

  const filteredInterns = useMemo(() => {
    if (!isAdmin) return [];
    const list = q
      ? interns.filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.email.toLowerCase().includes(q) ||
            i.department.toLowerCase().includes(q)
        )
      : interns.slice(0, 3);
    return list.slice(0, 5);
  }, [isAdmin, interns, q]);

  const filteredTasks = useMemo(() => {
    const list = q
      ? tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.assignedTo?.name?.toLowerCase().includes(q)
        )
      : tasks.slice(0, 4);
    return list.slice(0, 5);
  }, [tasks, q]);

  const flatItems = useMemo(() => {
    const nav = filteredNav.map((item) => ({
      key: item.id,
      path: item.path,
    }));
    const internRows = filteredInterns.map((intern) => ({
      key: `intern-${intern._id}`,
      path: `/admin/interns?search=${encodeURIComponent(intern.name)}`,
    }));
    const taskRows = filteredTasks.map((task) => ({
      key: `task-${task._id}`,
      path: isAdmin
        ? `/admin/tasks?search=${encodeURIComponent(task.title)}`
        : `/intern/dashboard?search=${encodeURIComponent(task.title)}`,
    }));
    return [...nav, ...internRows, ...taskRows];
  }, [filteredNav, filteredInterns, filteredTasks, isAdmin]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, flatItems.length]);

  const go = useCallback(
    (path) => {
      onClose?.();
      navigate(path);
    },
    [navigate, onClose]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (flatItems.length ? (prev + 1) % flatItems.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          flatItems.length ? (prev - 1 + flatItems.length) % flatItems.length : 0
        );
      } else if (e.key === "Enter" && flatItems[activeIndex]) {
        e.preventDefault();
        go(flatItems[activeIndex].path);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, flatItems, activeIndex, go]);

  if (!open) return null;

  const getItemIndex = (key) => flatItems.findIndex((item) => item.key === key);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4 bg-zinc-950/40 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg bg-white rounded-xl border border-[#E4E4E7] shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E4E4E7]">
          <Search className="h-4 w-4 text-[#71717A] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view, search tasks, or interns..."
            className="flex-1 text-sm text-[#09090B] placeholder:text-[#71717A] bg-transparent focus:outline-none"
          />
          <kbd className="text-[10px] font-mono-code px-1.5 py-0.5 rounded border border-[#E4E4E7] bg-zinc-50 text-[#71717A]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {filteredNav.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-medium text-[#71717A]">
                Navigation &amp; Actions
              </p>
              <div className="space-y-0.5">
                {filteredNav.map((item) => {
                  const Icon = item.icon;
                  const idx = getItemIndex(item.id);
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => go(item.path)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                        isActive
                          ? "bg-zinc-100 text-[#09090B]"
                          : "text-[#52525B] hover:bg-zinc-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className={`h-3.5 w-3.5 ${isActive ? "text-[#2563EB]" : "text-[#52525B]"}`} />
                        {item.label}
                      </span>
                      <ArrowRight className="h-3 w-3 text-[#71717A]" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {isAdmin && filteredInterns.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-medium text-[#71717A]">
                Interns {loading ? "(loading...)" : ""}
              </p>
              <div className="space-y-0.5">
                {filteredInterns.map((intern) => {
                  const key = `intern-${intern._id}`;
                  const idx = getItemIndex(key);
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={intern._id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() =>
                        go(`/admin/interns?search=${encodeURIComponent(intern.name)}`)
                      }
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left gap-2 ${
                        isActive ? "bg-zinc-100" : "hover:bg-zinc-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[#09090B] truncate block">
                          {intern.name}
                        </span>
                        <span className="text-[11px] text-[#71717A] truncate block">
                          {intern.department}
                        </span>
                      </div>
                      <Badge dot>{intern.status}</Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredTasks.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[11px] font-medium text-[#71717A]">
                Tasks {loading ? "(loading...)" : ""}
              </p>
              <div className="space-y-0.5">
                {filteredTasks.map((task) => {
                  const key = `task-${task._id}`;
                  const idx = getItemIndex(key);
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={task._id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() =>
                        go(
                          isAdmin
                            ? `/admin/tasks?search=${encodeURIComponent(task.title)}`
                            : `/intern/dashboard?search=${encodeURIComponent(task.title)}`
                        )
                      }
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left gap-2 ${
                        isActive ? "bg-zinc-100" : "hover:bg-zinc-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[#09090B] truncate block">
                          {task.title}
                        </span>
                        {task.assignedTo?.name && (
                          <span className="text-[11px] text-[#71717A] truncate block">
                            {task.assignedTo.name}
                          </span>
                        )}
                      </div>
                      <Badge dot>{task.status}</Badge>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {flatItems.length === 0 && (
            <div className="py-8 text-center text-xs text-[#71717A]">
              No matching commands, interns, or tasks.
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#E4E4E7] bg-zinc-50 flex items-center justify-between text-[11px] text-[#71717A]">
          <span>↑↓ Navigate · ↵ Select</span>
          <span>⌘K Toggle</span>
        </div>
      </div>
    </div>
  );
}
