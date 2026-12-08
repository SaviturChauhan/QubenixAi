export const DEPARTMENTS = [
  "AI & Machine Learning",
  "Full-Stack Development",
  "Backend Engineering",
  "Frontend Engineering",
  "UI/UX Design",
  "Data Science",
  "DevOps",
];

const SHORT_DEPT_MAP = {
  "AI & Machine Learning": "AI & ML",
  "Full-Stack Development": "Full-Stack",
  "Backend Engineering": "Backend",
  "Frontend Engineering": "Frontend",
  "UI/UX Design": "UI/UX",
  "Data Science": "Data Science",
  DevOps: "DevOps",
};

export const shortDepartment = (dept = "") => SHORT_DEPT_MAP[dept] || dept;

export const INTERN_STATUSES = ["Active", "Inactive", "Completed"];
export const TASK_PRIORITIES = ["Low", "Medium", "High"];
export const TASK_STATUSES = ["Pending", "In Progress", "Completed"];

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const formatRelativeTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDate(value);
};

export const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const startOfLocalDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const getDeadlineMeta = (deadline, status) => {
  if (!deadline) return { label: "No deadline", tone: "neutral" };
  if (status === "Completed") {
    return { label: formatDate(deadline), tone: "success" };
  }

  const targetDate = new Date(deadline);
  if (Number.isNaN(targetDate.getTime())) {
    return { label: "No deadline", tone: "neutral" };
  }

  const now = new Date();
  const diffDays = Math.round(
    (startOfLocalDay(targetDate) - startOfLocalDay(now)) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      label: `${Math.abs(diffDays)}d overdue`,
      tone: "danger",
    };
  }
  if (diffDays === 0) {
    return { label: "Due today", tone: "warning" };
  }
  if (diffDays === 1) {
    return { label: "Due tomorrow", tone: "warning" };
  }
  return { label: `${diffDays}d left`, tone: "neutral" };
};

export const isTaskOverdue = (task) => {
  if (!task || task.status === "Completed" || !task.deadline) return false;
  const target = new Date(task.deadline);
  if (Number.isNaN(target.getTime())) return false;
  return startOfLocalDay(target) < startOfLocalDay(new Date());
};

export const getInitials = (name = "") => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "QA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const isValidHttpUrl = (value) => {
  if (!value || !value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const escapeCsvField = (val) => {
  const str = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const downloadCsv = (filename, headers, rows) => {
  const lines = [
    headers.map(escapeCsvField).join(","),
    ...rows.map((row) => row.map(escapeCsvField).join(",")),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
