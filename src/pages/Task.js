import React, { useState, useEffect, useContext, useMemo, useCallback } from "react";
import "../components/TaskBoard.css";
import "./Task.css";
import DashboardLayout from "../layouts/DashboardLayout";
import AddTaskModal from "../components/AddTaskModal";
import TransferTaskModal from "../components/TransferTaskModal";
import EditTaskModal from "../components/EditTaskModal";
import SuccessPopup from "../components/SuccessPopup";
import BulkUploadModal from "../components/BulkUploadModal";
import { FaEye } from "react-icons/fa";
import TaskDetailsModal from "../components/TaskDetailsModal";
import { NotificationsContext } from "../context/NotificationsContext";
import getApiUrl from "../utils/api";
import { use } from "react";

const statusSummary = [
  { label: "All", color: "#7b6ef6" },
  { label: "Pending", color: "#a259e6" },
  { label: "Planned", color: "#4fc3f7" },
  { label: "WIP", color: "#ff9800" },
  { label: "Completed", color: "#4caf50" },
  { label: "Revalidate", color: "#f48fb1" },
  { label: "Delegated", color: "#ffb300" },
  { label: "Reopen", color: "#90a4ae" },
];

const priorityFilterOptions = [
  { value: "important", label: "Important" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const ageingFilterOptions = [
  { value: "lt1d", label: "Under 1 day", minMinutes: 0, maxMinutes: 1440 },
  {
    value: "1to3d",
    label: "1 - 3 days",
    minMinutes: 1440,
    maxMinutes: 4320,
  },
  {
    value: "3to7d",
    label: "3 - 7 days",
    minMinutes: 4320,
    maxMinutes: 10080,
  },
  {
    value: "7to30d",
    label: "7 - 30 days",
    minMinutes: 10080,
    maxMinutes: 43200,
  },
  {
    value: "gt30d",
    label: "30+ days",
    minMinutes: 43200,
    maxMinutes: Number.POSITIVE_INFINITY,
  },
];

const formatFileSize = (bytes) => {
  if (!bytes || Number.isNaN(Number(bytes)) || Number(bytes) <= 0) {
    return "";
  }
  const units = ["B", "KB", "MB", "GB"];
  let value = Number(bytes);
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  const rounded = value >= 100 || value % 1 === 0 ? value.toFixed(0) : value.toFixed(1);
  return `${rounded} ${units[index]}`;
};

function normalizeToDate(value) {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const numericDate = new Date(value);
    return Number.isNaN(numericDate.getTime()) ? null : numericDate;
  }

  const raw = String(value || "").trim();
  if (!raw) return null;

  const isoReady = raw.includes("T") ? raw : raw.replace(" ", "T");
  const date = new Date(isoReady);
  if (isNaN(date.getTime())) {
    return null;
  }

  const dayOnlyPattern = /^(\d{4}-\d{2}-\d{2})$/;
  const altDayPattern = /^(\d{2}[-/]\d{2}[-/]\d{4})$/;
  const midnightPattern = /[T\s]00:00(?::00)?(?:\.000)?(?:Z|[+-]\d{2}:?\d{2})?$/i;

  const isDayOnly =
    dayOnlyPattern.test(raw) ||
    altDayPattern.test(raw) ||
    (!/[T\s]\d{2}:\d{2}/.test(raw) && raw.length <= 10) ||
    midnightPattern.test(raw);

  if (isDayOnly) {
    date.setHours(23, 59, 59, 999);
  }

  return date;
}

const resolveTaskTargetDate = (task) =>
  task?.target_date ||
  task?.targetDate ||
  task?.target_end_date ||
  task?.targetEndDate ||
  task?.due_date ||
  task?.dueDate ||
  task?.end_date ||
  task?.endDate ||
  null;

function resolveTaskCompletionDate(task) {
  if (!task) return null;

  const normalizedStatus = (task?.status || task?.statusForCurrentUser || task?.originalStatus || "")
    .toString()
    .trim()
    .toLowerCase();

  const candidates = [
    task?.completed_at,
    task?.completedAt,
    task?.completion_at,
    task?.completionAt,
    task?.completed_on,
    task?.completedOn,
    task?.status_completed_at,
    task?.statusCompletedAt,
    task?.last_completed_at,
    task?.lastCompletedAt,
    task?.ageingCompletionAt,
    task?.ageing_completion_at,
  ];

  for (const value of candidates) {
    const parsed = normalizeToDate(value);
    if (parsed) {
      return parsed;
    }
  }

  if (typeof task?.ageingCompletionTimestamp === "number" && !Number.isNaN(task.ageingCompletionTimestamp)) {
    const timestampDate = normalizeToDate(task.ageingCompletionTimestamp);
    if (timestampDate) {
      return timestampDate;
    }
  }

  if (normalizedStatus === "completed") {
    const fallback = [
      task?.status_updated_at,
      task?.statusUpdatedAt,
      task?.completed_timestamp,
      task?.completedTimestamp,
      task?.updated_at,
      task?.updatedAt,
    ];

    for (const value of fallback) {
      const parsed = normalizeToDate(value);
      if (parsed) {
        return parsed;
      }
    }
  }

  return null;
}

function resolveTaskCompletionTimestamp(task) {
  if (!task) return null;

  if (typeof task.ageingCompletionTimestamp === "number" && !Number.isNaN(task.ageingCompletionTimestamp)) {
    return task.ageingCompletionTimestamp;
  }

  const parsed = normalizeToDate(task?.ageingCompletionTimestamp);
  if (parsed) {
    return parsed.getTime();
  }

  const completionDate = resolveTaskCompletionDate(task);
  return completionDate ? completionDate.getTime() : null;
}

const statusPriorityOrder = [
  "pending",
  "planned",
  "wip",
  "hold",
  "revalidate",
  "delegated",
  "reopen",
  "other",
];

const badgeClassLookup = {
  pending: "Pending",
  planned: "Planned",
  wip: "WIP",
  hold: "Pending",
  revalidate: "Revalidate",
  delegated: "Delegated",
  reopen: "Reopen",
  completed: "Completed",
};

function statusPriorityIndex(status) {
  const idx = statusPriorityOrder.indexOf(status);
  return idx === -1 ? statusPriorityOrder.length : idx;
}

function resolveAggregatedDisplayStatus(task, resolveStatusLabel) {
  const fallbackLabel = resolveStatusLabel(task?.status);
  const fallbackNormalized = fallbackLabel.toLowerCase();

  if (
    !task?.statusBreakdown ||
    typeof task.statusBreakdown !== "object" ||
    Object.keys(task.statusBreakdown).length === 0
  ) {
    return {
      label: fallbackLabel,
      normalized: fallbackNormalized,
    };
  }

  const entries = Object.entries(task.statusBreakdown)
    .map(([status, value]) => {
      const label = resolveStatusLabel(status);
      const normalized = (status || "")
        .toString()
        .trim()
        .toLowerCase();
      return {
        label,
        normalized,
        value: Number(value) || 0,
      };
    })
    .filter((entry) => entry.value > 0);

  if (entries.length === 0) {
    return {
      label: fallbackLabel,
      normalized: fallbackNormalized,
    };
  }

  const totalAssignees = entries.reduce((sum, entry) => sum + entry.value, 0);
  const distinctStatuses = new Set(entries.map((entry) => entry.normalized));

  if (distinctStatuses.size === 1) {
    const [onlyEntry] = entries;
    if (onlyEntry.normalized === "completed") {
      return { label: "Completed", normalized: "completed" };
    }
    return {
      label: onlyEntry.label,
      normalized: onlyEntry.normalized || fallbackNormalized,
    };
  }

  const outstanding = entries.filter(
    (entry) => entry.normalized !== "completed"
  );

  if (outstanding.length === 0) {
    return { label: "Completed", normalized: "completed" };
  }

  outstanding.sort(
    (a, b) => statusPriorityIndex(a.normalized) - statusPriorityIndex(b.normalized)
  );

  const outstandingTotal = outstanding.reduce(
    (sum, entry) => sum + entry.value,
    0
  );

  const primary = outstanding[0];
  const label =
    outstanding.length > 1
      ? `${primary.label} (${outstandingTotal}/${totalAssignees})`
      : primary.label;

  return {
    label,
    normalized: primary.normalized || fallbackNormalized,
  };
}

function formatStatusBreakdownTooltip(task, resolveStatusLabel) {
  if (
    !task?.statusBreakdown ||
    typeof task.statusBreakdown !== "object" ||
    Object.keys(task.statusBreakdown).length === 0
  ) {
    return "";
  }

  const parts = Object.entries(task.statusBreakdown)
    .map(([status, count]) => {
      const label = resolveStatusLabel(status);
      return `${label}: ${count}`;
    })
    .filter(Boolean);

  return parts.join(", ");
}

function calculateDelayMs(targetDateValue, cutoffDateValue = null) {
  const anchor = normalizeToDate(targetDateValue);
  if (!anchor) return null;

  let comparisonTimestamp = Date.now();
  if (cutoffDateValue !== null && cutoffDateValue !== undefined) {
    const cutoffDate = normalizeToDate(cutoffDateValue);
    if (cutoffDate) {
      comparisonTimestamp = Math.min(comparisonTimestamp, cutoffDate.getTime());
    }
  }

  const diff = comparisonTimestamp - anchor.getTime();
  return diff <= 0 ? 0 : diff;
}

function calculateAgeingMinutes(targetDateValue, cutoffDateValue = null) {
  const delayMs = calculateDelayMs(targetDateValue, cutoffDateValue);
  if (delayMs === null) return null;
  return Math.floor(delayMs / 60000);
}

function calculateAgeingDisplay(targetDateValue, cutoffDateValue = null) {
  const delayMs = calculateDelayMs(targetDateValue, cutoffDateValue);
  if (delayMs === null) return "";
  if (delayMs <= 0) return "0d";

  const seconds = Math.floor(delayMs / 1000);
  if (seconds < 60) return `${seconds}s`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const remM = minutes % 60;
    return remM > 0 ? `${hours}h ${remM}m` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    const remH = hours % 24;
    return remH > 0 ? `${days}d ${remH}h` : `${days}d`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    const remD = days % 30;
    return remD > 0 ? `${months}mo ${remD}d` : `${months}mo`;
  }

  const years = Math.floor(months / 12);
  const remMo = months % 12;
  return remMo > 0 ? `${years}y ${remMo}mo` : `${years}y`;
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Combine tasks that share a group_id so multi-assignee entries collapse into one row.
function aggregateTasksByGroup(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return [];
  }

  const groupMap = new Map();
  const order = [];

  tasks.forEach((task) => {
    const fallbackId = task?.id ?? `temp-${Math.random().toString(36).slice(2)}`;
    const hasGroup = task?.group_id !== null && task?.group_id !== undefined;
    const key = hasGroup ? `group-${task.group_id}` : `task-${fallbackId}`;

    if (!groupMap.has(key)) {
      groupMap.set(key, {
        ...task,
        primaryTaskId: task?.id ?? null,
        assignees: [],
        allTaskIds: [],
        start_date: task?.start_date || null,
        ageingCompletionTimestamp: null,
      });
      order.push(key);
    }

    const entry = groupMap.get(key);
    const completionDate = resolveTaskCompletionDate(task);
    const completionTimestamp = completionDate ? completionDate.getTime() : null;
    const fullName = `${task?.FirstName || ""} ${task?.LastName || ""}`
      .replace(/\s+/g, " ")
      .trim();

    entry.assignees.push({
      taskId: task?.id ?? null,
      userId: task?.assigned_to ?? null,
      name: fullName || "Unassigned",
      email: task?.email || "",
      status: task?.status || "",
      priority: task?.priority || "",
      due_date: task?.due_date || null,
      created_at: task?.created_at || null,
      start_date: task?.start_date || null,
      ageingCompletionTimestamp: completionTimestamp,
    });

    entry.allTaskIds.push(task?.id ?? null);

    if (completionTimestamp !== null) {
      entry.ageingCompletionTimestamp = entry.ageingCompletionTimestamp !== null
        ? Math.max(entry.ageingCompletionTimestamp, completionTimestamp)
        : completionTimestamp;
    }

    if (
      !entry.created_at ||
      (task?.created_at &&
        new Date(task.created_at) < new Date(entry.created_at))
    ) {
      entry.created_at = task?.created_at || entry.created_at;
    }

    if (
      task?.due_date &&
      (!entry.due_date || new Date(task.due_date) > new Date(entry.due_date))
    ) {
      entry.due_date = task.due_date;
    }

    if (task?.start_date) {
      if (!entry.start_date) {
        entry.start_date = task.start_date;
      } else {
        const taskStart = normalizeToDate(task.start_date);
        const entryStart = normalizeToDate(entry.start_date);
        if (taskStart && entryStart && taskStart < entryStart) {
          entry.start_date = task.start_date;
        }
      }
    }

    if (!entry.priority) {
      entry.priority = task?.priority || entry.priority;
    }
  });

  const aggregated = order.map((key) => {
    const entry = groupMap.get(key);
    const assignees = entry.assignees || [];
    const total = assignees.length;
    const uniqueNames = Array.from(
      new Set(assignees.map((a) => a.name).filter(Boolean))
    );
    const uniqueEmails = Array.from(
      new Set(assignees.map((a) => a.email).filter(Boolean))
    );
    const statusBreakdown = assignees.reduce((acc, assignee) => {
      const label = assignee.status || "Pending";
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});
    const statusSet = new Set(
      assignees
        .map((a) => (a.status || "").trim().toLowerCase())
        .filter(Boolean)
    );
    const aggregatedStatus =
      statusSet.size <= 1
        ? assignees[0]?.status || entry.status || "Pending"
        : "Mixed";

    const summaryName =
      total > 1
        ? `${uniqueNames[0] || "Multiple assignees"} +${total - 1} more`
        : uniqueNames[0] || "Unassigned";

    const emailPreview = (() => {
      if (total <= 1) {
        return uniqueEmails[0] || "";
      }
      const previewList = uniqueEmails.filter(Boolean).slice(0, 2);
      const remaining = uniqueEmails.length - previewList.length;
      if (remaining > 0) {
        previewList.push(`+${remaining} more`);
      }
      return previewList.join(", ");
    })();

    const firstName =
      total === 1
        ? uniqueNames[0]?.split(/\s+/)[0] || uniqueNames[0] || "Unassigned"
        : summaryName;
    const lastName =
      total === 1
        ? uniqueNames[0]?.split(/\s+/).slice(1).join(" ")
        : "";

    const completionTimestamp = assignees.reduce((max, assignee) => {
      const candidate = assignee?.ageingCompletionTimestamp;
      if (typeof candidate === "number" && !Number.isNaN(candidate)) {
        return max === null ? candidate : Math.max(max, candidate);
      }
      return max;
    }, entry.ageingCompletionTimestamp ?? null);

    return {
      ...entry,
      id: entry.primaryTaskId ?? entry.id,
      representativeTaskId: entry.primaryTaskId ?? entry.id,
      hasMultipleAssignees: total > 1,
      status: aggregatedStatus,
      statusBreakdown,
      FirstName: firstName,
      LastName: lastName,
      email: emailPreview,
      displayGivenToName:
        total === 1 ? uniqueNames[0] || "Unassigned" : summaryName,
      displayGivenToEmail: emailPreview,
      ageingCompletionTimestamp: completionTimestamp,
    };
  });

  return aggregated;
}

const Task = () => {
  const [showAddTask, setShowAddTask] = useState(false);
  const [showTransferTask, setShowTransferTask] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const lastPopupAtRef = React.useRef(0);
  const showSuccessOnce = (msg) => {
    const now = Date.now();
    if (now - lastPopupAtRef.current < 3000) return; // Increased to 3 seconds
    lastPopupAtRef.current = now;
    setSuccessMessage(msg);
    setShowSuccess(true);
  };
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionTask, setActionTask] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [userId, setUserId] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [allEmployees, setAllEmployees] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedAgeingRange, setSelectedAgeingRange] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [pendingFocusId, setPendingFocusId] = useState(null);
  const [highlightTaskId, setHighlightTaskId] = useState(null);
  const { addNotification } = useContext(NotificationsContext);
  const setNowTick = useState(0)[1];
  const [showRemarksModal, setShowRemarksModal] = useState(false);
  const [taskRemarks, setTaskRemarks] = useState([]);
  const [isTaskReloading, setIsTaskReloading] = useState(true);
  const statusLabelLookup = useMemo(() => {
    const map = new Map();
    statusSummary.forEach((card) => {
      map.set(card.label.toLowerCase(), card.label);
    });
    return map;
  }, []);

  const resolveStatusLabel = useCallback(
    (value) => {
      const fallback = (value || "Pending").toString().trim();
      if (!fallback) {
        return "Pending";
      }
      const match = statusLabelLookup.get(fallback.toLowerCase());
      return match || fallback;
    },
    [statusLabelLookup]
  );

  const resolveAgeingMinutes = useCallback(
    (task) => {
      if (!task) return null;
      const { normalized } = resolveAggregatedDisplayStatus(
        task,
        resolveStatusLabel
      );
      const completionTimestamp =
        normalized === "completed"
          ? resolveTaskCompletionTimestamp(task)
          : null;
      return calculateAgeingMinutes(
        resolveTaskTargetDate(task),
        completionTimestamp
      );
    },
    [resolveStatusLabel]
  );

  const resolveAgeingDisplayString = useCallback(
    (task) => {
      if (!task) return "";
      const { normalized } = resolveAggregatedDisplayStatus(
        task,
        resolveStatusLabel
      );
      const completionTimestamp =
        normalized === "completed"
          ? resolveTaskCompletionTimestamp(task)
          : null;
      return calculateAgeingDisplay(
        resolveTaskTargetDate(task),
        completionTimestamp
      );
    },
    [resolveStatusLabel]
  );

  const statusCounts = useMemo(() => {
    const counts = { All: 0 };
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return counts;
    }

    tasks.forEach((task) => {
      counts.All += 1;

      if (
        task?.statusBreakdown &&
        typeof task.statusBreakdown === "object" &&
        Object.keys(task.statusBreakdown).length > 0
      ) {
        const entries = Object.entries(task.statusBreakdown)
          .map(([status, value]) => ({
            label: resolveStatusLabel(status),
            normalized: (status || "").toString().trim().toLowerCase(),
            value: Number(value) || 0,
          }))
          .filter((entry) => entry.value > 0);

        if (entries.length === 0) {
          const fallbackLabel = resolveStatusLabel(task?.status);
          counts[fallbackLabel] = (counts[fallbackLabel] || 0) + 1;
          return;
        }

        const distinctStatuses = new Set(
          entries.map((entry) => entry.normalized)
        );

        if (distinctStatuses.size === 1) {
          const [onlyEntry] = entries;
          if (onlyEntry.normalized === "completed") {
            counts.Completed = (counts.Completed || 0) + 1;
          } else {
            counts[onlyEntry.label] = (counts[onlyEntry.label] || 0) + 1;
          }
        }

        return; // Mixed groups are counted only in "All".
      }

      const label = resolveStatusLabel(task?.status);
      counts[label] = (counts[label] || 0) + 1;
    });

    counts.All = tasks.length;

    return counts;
  }, [tasks, resolveStatusLabel]);

  useEffect(() => {
    let cancelled = false;

    const fetchUser = async () => {
      try {
        const res = await fetch(getApiUrl("api/auth/me"), {
          credentials: "include",
        });
        if (!res.ok) return;
        const data = await res.json();
        const resolvedId =
          data.user?.userId ||
          data.user?.id ||
          data.userId ||
          data.id ||
          data.user?.sub;
        if (resolvedId && !cancelled) {
          setUserId(resolvedId);
        }
      } catch (err) {
        console.error("Error fetching user:", err);
      }
    };

    const fetchEmployees = async () => {
      try {
        const res = await fetch(getApiUrl("api/auth/employees"));
        if (!res.ok) throw new Error("Failed to load employees");
        const data = await res.json();
        if (!cancelled) {
          setEmployees(data);
          setAllEmployees(data);
          setFilteredEmployees(data);
        }
      } catch (err) {
        console.error("Error fetching employees:", err);
        if (!cancelled) {
          setEmployees([]);
          setAllEmployees([]);
          setFilteredEmployees([]);
        }
      }
    };

    const fetchDepartments = async () => {
      try {
        const res = await fetch(getApiUrl("api/auth/departments"));
        if (!res.ok) throw new Error("Failed to load departments");
        const data = await res.json();
        if (!cancelled) {
          setDepartments(data);
        }
      } catch (err) {
        console.error("Error fetching departments:", err);
        if (!cancelled) {
          setDepartments([]);
        }
      }
    };

    const fetchProjects = async () => {
      try {
        const res = await fetch(getApiUrl("api/projects"));
        if (!res.ok) throw new Error("Failed to load projects");
        const data = await res.json();
        if (!cancelled) {
          setProjects(data);
        }
      } catch (err) {
        console.error("Error fetching projects:", err);
        if (!cancelled) {
          setProjects([]);
        }
      }
    };

    fetchUser();
    fetchEmployees();
    fetchDepartments();
    fetchProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const storedFocusId = sessionStorage.getItem("taskboard:focusTaskId");
    if (storedFocusId) {
      setPendingFocusId(storedFocusId);
      sessionStorage.removeItem("taskboard:focusTaskId");
    }
  }, []);

  useEffect(() => {
    if (!pendingFocusId || !Array.isArray(tasks) || tasks.length === 0) {
      return;
    }

    const targetId = String(pendingFocusId);
    const match = tasks.find((task) => {
      if (!task) return false;
      const idCandidates = [task.id, task.representativeTaskId];
      if (Array.isArray(task.allTaskIds)) {
        idCandidates.push(...task.allTaskIds);
      }
      return idCandidates.some((candidate) => String(candidate) === targetId);
    });

    if (match) {
      const resolvedId = match.id ?? match.representativeTaskId ?? pendingFocusId;
      setHighlightTaskId(String(resolvedId));
      setPendingFocusId(null);
    }
  }, [pendingFocusId, tasks]);

  useEffect(() => {
    if (!highlightTaskId) return;
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const attemptFocus = () => {
      const selector = `[data-task-row="${highlightTaskId}"]`;
      const row = document.querySelector(selector);
      if (row && typeof row.scrollIntoView === "function") {
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        return true;
      }
      return false;
    };

    const immediateSuccess = attemptFocus();
    let retryTimer = null;

    if (!immediateSuccess) {
      retryTimer = window.setTimeout(attemptFocus, 180);
    }

    const clearHighlightTimer = window.setTimeout(() => {
      setHighlightTaskId(null);
    }, 3500);

    return () => {
      if (retryTimer) {
        window.clearTimeout(retryTimer);
      }
      window.clearTimeout(clearHighlightTimer);
    };
  }, [highlightTaskId, filteredTasks]);

  // Live ageing ticker: re-render every second so seconds/minutes update
  useEffect(() => {
    const id = setInterval(() => setNowTick((t) => (t + 1) % 1_000_000), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!userId) {
      setTasks([]);
      setFilteredTasks([]);
      return;
    }

    let cancelled = false;

    const loadTasks = async () => {
      setIsTaskReloading(true);
      try {
        const res = await fetch(getApiUrl(`api/task/user/${userId}`), {
          credentials: "include",
        });
        if (!res.ok) {
          throw new Error("Failed to fetch tasks");
        }
        const data = await res.json();
        let tasksArr = [];
        if (Array.isArray(data)) {
          tasksArr = data;
        } else if (data && Array.isArray(data.tasks)) {
          tasksArr = data.tasks;
        }
        const sanitizedTasks = (tasksArr || []).filter((task) => {
          const normalizedStatus = (task?.status || "")
            .toString()
            .trim()
            .toLowerCase();
          if (normalizedStatus === "delegated") {
            return false;
          }
          if (task?.isDelegatedByMe) {
            return false;
          }
          return true;
        });

        const sortedTasks = sanitizedTasks.slice().sort((a, b) => {
          return new Date(b.created_at) - new Date(a.created_at);
        });

        const aggregatedTasks = aggregateTasksByGroup(sortedTasks);

        if (!cancelled) {
          setTasks(aggregatedTasks);
          setFilteredTasks(aggregatedTasks);
        }
      } catch (err) {
        console.error("Error fetching tasks:", err);
        if (!cancelled) {
          setTasks([]);
          setFilteredTasks([]);
        }
      }
      finally {
        setIsTaskReloading(false);
      }
    };

    loadTasks();

    return () => {
      cancelled = true;
    };
  }, [userId, showSuccess]);

  // Filter employees based on selected department
  useEffect(() => {
    if (selectedDepartment) {
      const filtered = allEmployees.filter(
        (emp) =>
          emp.department_id &&
          emp.department_id.toString() === selectedDepartment.toString()
      );
      setFilteredEmployees(filtered);
      setSelectedEmployee(""); // Reset employee selection when department changes
    } else {
      setFilteredEmployees(allEmployees);
      setSelectedEmployee("");
    }
  }, [selectedDepartment, allEmployees]);

  // Filter tasks based on selected status, department and employee
  useEffect(() => {
    let filtered = [...tasks];

    const norm = (s) => (s || "").toString().trim().toLowerCase();

    if (selectedStatus && selectedStatus !== "All") {
      const target = norm(selectedStatus);
      filtered = filtered.filter((task) => {
        if (task.hasMultipleAssignees && Array.isArray(task.assignees)) {
          const assigneeStatuses = task.assignees
            .map((assignee) => norm(assignee.status))
            .filter(Boolean);
          if (assigneeStatuses.length === 0) return false;

          const distinctStatuses = new Set(assigneeStatuses);

          if (target === "completed") {
            return (
              distinctStatuses.size === 1 &&
              distinctStatuses.has("completed")
            );
          }

          if (distinctStatuses.size > 1) {
            return false; // Mixed group: only show under "All".
          }

          return distinctStatuses.has(target);
        }
        return norm(task.status) === target;
      });
    }

    if (selectedDepartment) {
      const departmentId = parseInt(selectedDepartment, 10);
      filtered = filtered.filter((task) => {
        if (task.hasMultipleAssignees && Array.isArray(task.assignees)) {
          return task.assignees.some((assignee) => {
            const emp = allEmployees.find((e) => e.id === assignee.userId);
            return (
              emp &&
              emp.department_id !== null &&
              Number(emp.department_id) === departmentId
            );
          });
        }
        const taskEmployee = allEmployees.find(
          (emp) => emp.id === task.assigned_to
        );
        return (
          taskEmployee &&
          taskEmployee.department_id !== null &&
          Number(taskEmployee.department_id) === departmentId
        );
      });
    }

    if (selectedEmployee) {
      /*const employeeId = parseInt(selectedEmployee, 10);
      filtered = filtered.filter((task) => {
        if (task.hasMultipleAssignees && Array.isArray(task.assignees)) {
          return task.assignees.some(
            (assignee) => Number(assignee.userId) === employeeId
          );
        }
        return Number(task.assigned_to) === employeeId;
      });*/

      filtered = filtered.filter((task) => {
        return task.assignee?.id?.trim().toString() === selectedEmployee.trim().toString();
      });
    }

    if (selectedPriority) {
      const targetPriority = norm(selectedPriority);
      filtered = filtered.filter((task) => {
        if (task.hasMultipleAssignees && Array.isArray(task.assignees)) {
          return task.assignees.some(
            (assignee) => norm(assignee.priority) === targetPriority
          );
        }
        return norm(task.priority) === targetPriority;
      });
    }

    if (selectedProject) {
      filtered = filtered.filter((task) => {
        return task.project?.id?.toString() === selectedProject.toString();
      });
    }

    if (selectedAgeingRange) {
      const range = ageingFilterOptions.find(
        (option) => option.value === selectedAgeingRange
      );
      if (range) {
        filtered = filtered.filter((task) => {
          const minutes = resolveAgeingMinutes(task);
          if (minutes === null) return false;
          return (
            minutes >= (range.minMinutes || 0) &&
            minutes <
            (Number.isFinite(range.maxMinutes)
              ? range.maxMinutes
              : Number.POSITIVE_INFINITY)
          );
        });
      }
    }

    setFilteredTasks(filtered);
  }, [
    tasks,
    selectedStatus,
    selectedDepartment,
    selectedProject,
    selectedEmployee,
    selectedPriority,
    selectedAgeingRange,
    allEmployees,
    resolveAgeingMinutes,
  ]);

  // Keep selection in sync with filtered view
  useEffect(() => {
    // Remove selections not present in current filteredTasks
    const filteredIds = new Set(filteredTasks.map((t) => t.id));
    const nextSelected = selectedTasks.filter((id) => filteredIds.has(id));
    if (nextSelected.length !== selectedTasks.length)
      setSelectedTasks(nextSelected);
    setSelectAll(
      nextSelected.length > 0 &&
      nextSelected.length === filteredTasks.length &&
      filteredTasks.length > 0
    );
  }, [filteredTasks, selectedTasks]);

  // Selection handlers
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedTasks([]);
      setSelectAll(false);
    } else {
      setSelectedTasks(filteredTasks.map((t) => t.id));
      setSelectAll(true);
    }
  };

  const handleTaskSelect = (taskId) => {
    if (selectedTasks.includes(taskId)) {
      const next = selectedTasks.filter((id) => id !== taskId);
      setSelectedTasks(next);
      setSelectAll(false);
    } else {
      const next = [...selectedTasks, taskId];
      setSelectedTasks(next);
      if (next.length === filteredTasks.length) setSelectAll(true);
    }
  };

  const getExportData = () => {
    if (selectedTasks.length > 0) {
      const setIds = new Set(selectedTasks);
      return filteredTasks.filter((t) => setIds.has(t.id));
    }
    return filteredTasks;
  };

  const handleSearch = () => {
    // The filtering is already handled by useEffect above
    // This function can be used for additional search logic if needed
  };

  const handleReset = () => {
    setSelectedDepartment("");
    setSelectedEmployee("");
    setSelectedAgeingRange("");
    setSelectedPriority("");
    setFilteredEmployees(allEmployees);
    setFilteredTasks(tasks);
  };

  // Handle action button click
  const handleActionClick = (task) => {
    const normalizedTask = {
      ...task,
      canEdit: typeof task?.canEdit === "boolean" ? task.canEdit : true,
      canDelete: typeof task?.canDelete === "boolean" ? task.canDelete : true,
    };
    setActionTask(normalizedTask);
    setShowActionModal(true);
  };

  // Handle edit task
  const handleEditTask = () => {
    setEditTask(actionTask);
    setShowEditModal(true);
    setShowActionModal(false);
    setActionTask(null);
  };

  // Handle view remarks
  const handleViewRemarks = async () => {
    if (!actionTask) return;

    try {
      // Fetch task details including remarks
      const response = await fetch(getApiUrl(`api/task/${actionTask.id}`), {
        credentials: "include",
      });

      if (response.ok) {
        const taskData = await response.json();

        const actions = Array.isArray(taskData.actions)
          ? taskData.actions
          : [];

        const remarks = actions.map((action, idx) => {
          const attachments = Array.isArray(action.attachments)
            ? action.attachments.map((file, fileIdx) => ({
              id: file.id || `${action.id || idx}-att-${fileIdx}`,
              name: file.originalName || file.fileName || `Attachment ${fileIdx + 1}`,
              size: file.fileSize,
              url: file.fileName
                ? getApiUrl(`uploads/${encodeURIComponent(file.fileName)}`)
                : null,
            }))
            : [];

          return {
            id: action.id || idx,
            status: action.status || taskData.status,
            remark: action.remark || "",
            createdAt: action.createdAt || new Date().toISOString(),
            createdBy: action.createdBy || "System",
            attachments,
          };
        });

        if (remarks.length === 0) {
          if (taskData.statusRemark && taskData.statusRemark.trim()) {
            remarks.push({
              id: 1,
              status: taskData.status,
              remark: taskData.statusRemark,
              createdAt: new Date().toISOString(),
              createdBy: taskData.FirstName
                ? `${taskData.FirstName} ${taskData.LastName}`
                : "System",
              attachments: [],
            });
          } else {
            remarks.push({
              id: 1,
              status: taskData.status,
              remark: "No remarks available for this task.",
              createdAt: new Date().toISOString(),
              createdBy: "System",
              attachments: [],
            });
          }
        }

        setTaskRemarks(remarks);
        setShowRemarksModal(true);
        setShowActionModal(false);
      } else {
        throw new Error("Failed to fetch task details");
      }
    } catch (error) {
      console.error("Error fetching remarks:", error);
      // Show error message if fetch fails
      setTaskRemarks([
        {
          id: 1,
          status: actionTask.status,
          remark:
            "Unable to load remarks. Please check your connection and try again.",
          createdAt: new Date().toISOString(),
          createdBy: "System",
          attachments: [],
        },
      ]);
      setShowRemarksModal(true);
      setShowActionModal(false);
    }
  };

  // Handle delete task
  const handleDeleteTask = () => {
    if (!actionTask) return;
    // Optimistic UI update
    const prevTasks = [...tasks];
    const prevFilteredTasks = Array.isArray(filteredTasks)
      ? [...filteredTasks]
      : [];
    const deletedTaskTitle = actionTask?.title;
    const deletedTaskId = actionTask?.id;
    const nextTasks = tasks.filter((task) => task.id !== actionTask.id);
    setTasks(nextTasks);
    setFilteredTasks((prev) =>
      Array.isArray(prev)
        ? prev.filter((task) => task.id !== actionTask.id)
        : prev
    );
    setShowActionModal(false);
    setActionTask(null);
    setSuccessMessage("Task deleted successfully!");
    setShowSuccess(true);
    // Do not emit optimistic delete notification; backend now persists it to avoid duplicates
    fetch(getApiUrl(`api/task/${actionTask.id}`), {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currentUserId: userId,
      }),
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) {
          setTasks(prevTasks);
          setFilteredTasks(prevFilteredTasks);
          alert("Failed to delete task.");
          setShowSuccess(false);
        }
      })
      .catch((err) => {
        setTasks(prevTasks);
        setFilteredTasks(prevFilteredTasks);
        alert("Failed to delete task.");
        setShowSuccess(false);
        try {
          addNotification({
            type: "info",
            title: "Delete failed",
            message: deletedTaskTitle
              ? `Couldn't delete "${deletedTaskTitle}". Restored in the list.`
              : "Couldn't delete the task. Restored in the list.",
            meta: { taskId: deletedTaskId },
          });
        } catch { }
      });
  };

  // Handle task updated
  const handleTaskUpdated = () => {
    setSuccessMessage("Task updated successfully!");
    setShowSuccess(true);
    // Refresh tasks list
    fetch(getApiUrl(`api/task/user/${userId}`), { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        let tasksArr = [];
        if (Array.isArray(data)) {
          tasksArr = data;
        } else if (data && Array.isArray(data.tasks)) {
          tasksArr = data.tasks;
        }
        // Sort by due_date descending (newest first)
        tasksArr.sort((a, b) => new Date(b.due_date) - new Date(a.due_date));
        const aggregatedTasks = aggregateTasksByGroup(tasksArr);
        setTasks(aggregatedTasks);
        setFilteredTasks(aggregatedTasks);
      })
      .catch((err) => {
        console.error("Error refreshing tasks:", err);
      });
  };

  const handleBulkUploadSuccess = () => {
    setSuccessMessage("Bulk upload completed successfully!");
    setShowSuccess(true);
    // Refresh tasks list
    if (userId) {
      fetch(getApiUrl(`api/task/user/${userId}`), { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          let tasksArr = [];
          if (Array.isArray(data)) {
            tasksArr = data;
          } else if (data && Array.isArray(data.tasks)) {
            tasksArr = data.tasks;
          }
          // Sort by due_date descending (newest first)
          tasksArr.sort((a, b) => new Date(b.due_date) - new Date(a.due_date));
          const aggregatedTasks = aggregateTasksByGroup(tasksArr);
          setTasks(aggregatedTasks);
          setFilteredTasks(aggregatedTasks);
        })
        .catch(() => setTasks([]));
    }
  };

  // Export helpers
  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) {
      alert("No data to export!");
      return;
    }
    const headers = [
      "S. No.",
      "Task Name",
      "Target End Date",
      "Priority",
      "Ageing",
      "Status",
      "Given To Name",
      "Given To Email",
    ];

    const rows = data.map((task, idx) => [
      idx + 1,
      task.title || "",
      task.due_date ? new Date(task.due_date).toLocaleDateString() : "",
      task.priority || "",
      resolveAgeingDisplayString(task),
      task.status || "",
      (task.displayGivenToName ||
        `${task.FirstName || ""} ${task.LastName || ""}`.trim()),
      task.displayGivenToEmail || task.email || "",
    ]);

    const csv = [
      headers.join(","),
      ...rows.map((row) =>
        row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const exportToExcel = async (data, filename) => {
    if (!data || data.length === 0) {
      alert("No data to export!");
      return;
    }
    try {
      const XLSX = await import("xlsx");
      const sheetData = data.map((task, idx) => ({
        "S. No.": idx + 1,
        "Task Name": task.title || "",
        "Target End Date": task.due_date
          ? new Date(task.due_date).toLocaleDateString()
          : "",
        Priority: task.priority || "",
        Ageing: resolveAgeingDisplayString(task),
        Status: task.status || "",
        "Given To Name":
          task.displayGivenToName ||
          `${task.FirstName || ""} ${task.LastName || ""}`.trim(),
        "Given To Email": task.displayGivenToEmail || task.email || "",
      }));
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(sheetData);
      const colWidths = Object.keys(sheetData[0]).map((key) => ({
        wch: Math.max(
          key.length,
          ...sheetData.map((r) => String(r[key]).length)
        ),
      }));
      ws["!cols"] = colWidths;
      XLSX.utils.book_append_sheet(wb, ws, "Deputed Tasks");
      XLSX.writeFile(wb, `${filename}.xlsx`);
    } catch (e) {
      console.error("Excel export failed", e);
      alert("Excel export failed. Please try CSV instead.");
    }
  };

  const handleExport = async (format) => {
    setExportLoading(true);
    try {
      const dataToExport = getExportData();
      if (!dataToExport || dataToExport.length === 0) {
        alert("No data to export for current selection/filters!");
        return;
      }
      let filename = `DeputedTasks_${selectedTasks.length > 0 ? "Selected" : selectedStatus
        }_${new Date().toISOString().split("T")[0]}`;
      if (format === "csv") exportToCSV(dataToExport, filename);
      if (format === "excel") await exportToExcel(dataToExport, filename);
      setShowExportModal(false);
      setSuccessMessage(
        `Exported ${dataToExport.length} task(s) as ${format.toUpperCase()}`
      );
      setShowSuccess(true);
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <DashboardLayout
      modalOpen={
        showAddTask || showTransferTask || showEditModal || showBulkUpload
      }
    >
      <AddTaskModal
        open={showAddTask}
        onClose={() => setShowAddTask(false)}
        onTaskCreated={() => {
          showSuccessOnce("Task created successfully!");
        }}
      />
      <TransferTaskModal
        open={showTransferTask}
        onClose={() => setShowTransferTask(false)}
      />
      <EditTaskModal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        onTaskUpdated={handleTaskUpdated}
        task={editTask}
        employees={employees}
      />
      <BulkUploadModal
        open={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        onBulkUploadSuccess={handleBulkUploadSuccess}
      />
      {showSuccess && (
        <SuccessPopup
          message={successMessage}
          onClose={() => setShowSuccess(false)}
        />
      )}
      <TaskDetailsModal
        open={showDetails}
        onClose={() => setShowDetails(false)}
        task={selectedTask}
      />

      {/* Action Modal */}
      {showActionModal && actionTask && (
        <div className="action-modal-overlay">
          <div className="action-modal">
            <div className="action-modal-header">
              <h3>Task Actions</h3>
              <button
                className="action-modal-close"
                onClick={() => setShowActionModal(false)}
              >
                ×
              </button>
            </div>
            <div className="action-modal-content">
              <p>
                <strong>Task:</strong> {actionTask.title}
              </p>
              <p>
                <strong>Status:</strong> {actionTask.status}
              </p>
            </div>
            <div className="action-modal-buttons">
              <button
                className="action-edit-btn"
                onClick={handleEditTask}
                disabled={actionTask?.canEdit === false}
                title={
                  actionTask?.canEdit === false ? "Edit permission denied" : ""
                }
              >
                ✏️ Edit Task
              </button>
              <button
                className="action-remarks-btn"
                onClick={handleViewRemarks}
              >
                📝 View Remarks
              </button>
              <button
                className="action-delete-btn"
                onClick={handleDeleteTask}
                disabled={actionTask?.canDelete === false}
                title={
                  actionTask?.canDelete === false
                    ? "Delete permission denied"
                    : ""
                }
              >
                🗑️ Delete Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remarks Modal */}
      {showRemarksModal && (
        <div className="action-modal-overlay">
          <div className="action-modal">
            <div className="action-modal-header">
              <h3>Task Remarks</h3>
              <button
                className="action-modal-close"
                onClick={() => setShowRemarksModal(false)}
              >
                ×
              </button>
            </div>
            <div className="action-modal-content">
              <p>
                <strong>Task:</strong> {actionTask?.title}
              </p>
              <p>
                <strong>Current Status:</strong> {actionTask?.status}
              </p>
            </div>
            <div
              className="remarks-content"
              style={{
                maxHeight: "400px",
                overflowY: "auto",
                marginBottom: "20px",
              }}
            >
              {taskRemarks.length > 0 ? (
                taskRemarks.map((remark, index) => (
                  <div
                    key={remark.id || index}
                    style={{
                      border: "1px solid #e0e0e0",
                      borderRadius: "8px",
                      padding: "15px",
                      marginBottom: "10px",
                      background: "#f9f9f9",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: "bold",
                          color: "#333",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          background:
                            remark.status === "Completed"
                              ? "#e8f5e8"
                              : remark.status === "Hold"
                                ? "#fff3cd"
                                : remark.status === "Revalidate"
                                  ? "#f8d7da"
                                  : remark.status === "WIP"
                                    ? "#d1ecf1"
                                    : "#e2e3e5",
                        }}
                      >
                        {remark.status}
                      </span>
                      <span style={{ fontSize: "0.85rem", color: "#666" }}>
                        {new Date(remark.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div
                      style={{
                        color: "#555",
                        lineHeight: "1.4",
                        background: "#fff",
                        padding: "10px",
                        borderRadius: "4px",
                        border: "1px solid #e9ecef",
                        minHeight: "40px",
                      }}
                    >
                      {remark.remark}
                    </div>
                    {Array.isArray(remark.attachments) &&
                      remark.attachments.length > 0 && (
                        <div
                          style={{
                            marginTop: "10px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                          }}
                        >
                          <span
                            style={{
                              fontSize: "0.82rem",
                              fontWeight: 600,
                              color: "#333",
                            }}
                          >
                            Attachments
                          </span>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: 6,
                            }}
                          >
                            {remark.attachments.map((file, index) => {
                              const attachmentKey =
                                file.id || `${remark.id}-att-${index}`;
                              const content = (
                                <>
                                  <span>{file.name}</span>
                                  {file.size ? (
                                    <span
                                      style={{
                                        color: "#666",
                                        fontSize: "0.75rem",
                                      }}
                                    >
                                      {formatFileSize(file.size)}
                                    </span>
                                  ) : null}
                                </>
                              );

                              return file.url ? (
                                <a
                                  key={attachmentKey}
                                  href={file.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    color: "#1a73e8",
                                    textDecoration: "none",
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  {content}
                                </a>
                              ) : (
                                <div
                                  key={attachmentKey}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                    color: "#555",
                                    fontSize: "0.85rem",
                                  }}
                                >
                                  {content}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "#888",
                        marginTop: "8px",
                      }}
                    >
                      <strong>By:</strong> {remark.createdBy}
                    </div>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    color: "#666",
                    padding: "20px",
                  }}
                >
                  No remarks available for this task.
                </div>
              )}
            </div>
            <div className="action-modal-buttons">
              <button
                className="action-close-btn"
                onClick={() => setShowRemarksModal(false)}
                style={{
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "5px",
                  cursor: "pointer",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="task-page-container">
        {/* Move filters and action buttons above the cards */}
        <div className="task-page-filters">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <select
              className="task-filter-select"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              <option value="">Select Department</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <select
              className="task-filter-select"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
            >
              <option value="">Select project</option>
              {projects.map((proj) => (
                <option key={proj.id} value={proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>

            <select
              className="task-filter-select"
              value={selectedEmployee}
              onChange={(e) => setSelectedEmployee(e.target.value)}
            >
              <option value="">Select Employee</option>
              {filteredEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.FirstName} {emp.LastName}
                </option>
              ))}
            </select>
            <select
              className="task-filter-select"
              value={selectedAgeingRange}
              onChange={(e) => setSelectedAgeingRange(e.target.value)}
            >
              <option value="">Ageing (All)</option>
              {ageingFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <select
              className="task-filter-select"
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
            >
              <option value="">Priority (All)</option>
              {priorityFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button className="task-filter-btn" onClick={handleSearch}>
              <img
                src={require("../assets/magnifier.png")}
                alt="Search"
                style={{ width: 18, height: 18, filter: "invert(1)" }}
              />
            </button>
            <button className="task-reset-btn" onClick={handleReset}>
              <img
                src={require("../assets/refresh.png")}
                alt="Refresh"
                style={{ width: 18, height: 18, filter: "invert(1)" }}
              />
            </button>
          </div>
          <div className="task-action-buttons">
            <button
              className="task-export-btn"
              onClick={() => setShowExportModal(true)}
            >
              Export Data
            </button>
            <button
              className="task-bulk-btn"
              onClick={() => setShowBulkUpload(true)}
            >
              Bulk Upload
            </button>
            <button
              className="task-transfer-btn"
              style={{ display: "none" }}
              onClick={() => setShowTransferTask(true)}
            >
              Transfer Task
            </button>
            <button
              className="task-create-btn"
              onClick={() => setShowAddTask(true)}
            >
              Create New Task
            </button>
          </div>
        </div>

        {/* Export Modal */}
        {showExportModal && (
          <div
            className="export-modal-overlay"
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              background: "rgba(0,0,0,0.18)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            onClick={() => setShowExportModal(false)}
          >
            <div
              className="export-modal"
              style={{
                background: "#fff",
                borderRadius: 18,
                boxShadow: "0 8px 32px rgba(60,60,120,0.18)",
                minWidth: 400,
                maxWidth: 500,
                width: "90%",
                padding: "32px 28px 28px 28px",
                position: "relative",
                animation: "fadeInModal 0.3s cubic-bezier(.4,2,.6,1)",
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="export-modal-header"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <h3
                  style={{
                    fontSize: "1.35rem",
                    fontWeight: 700,
                    color: "#22223b",
                    margin: 0,
                    letterSpacing: "-0.5px",
                  }}
                >
                  Export Deputed Task Data
                </h3>
                <button
                  className="export-modal-close"
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: 22,
                    color: "#888",
                    cursor: "pointer",
                    borderRadius: "50%",
                    width: 32,
                    height: 32,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "background 0.2s",
                  }}
                  onMouseOver={(e) =>
                    (e.currentTarget.style.background = "#f2f2f2")
                  }
                  onMouseOut={(e) =>
                    (e.currentTarget.style.background = "none")
                  }
                  onClick={() => setShowExportModal(false)}
                >
                  ×
                </button>
              </div>
              <div style={{ color: "#444", fontSize: "1rem", fontWeight: 500 }}>
                {selectedTasks.length > 0
                  ? `Exporting ${selectedTasks.length} selected task(s)`
                  : `Exporting ${filteredTasks.length} task(s) in view`}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  flexWrap: "wrap",
                  justifyContent: "center",
                }}
              >
                <button
                  onClick={() => handleExport("csv")}
                  disabled={exportLoading}
                  style={{
                    padding: "16px 20px",
                    borderRadius: 12,
                    background: "#4caf50",
                    color: "#fff",
                    border: "none",
                    cursor: exportLoading ? "not-allowed" : "pointer",
                    fontWeight: 700,
                    minWidth: 140,
                  }}
                >
                  CSV
                </button>
                <button
                  onClick={() => handleExport("excel")}
                  disabled={exportLoading}
                  style={{
                    padding: "16px 20px",
                    borderRadius: 12,
                    background: "#2196f3",
                    color: "#fff",
                    border: "none",
                    cursor: exportLoading ? "not-allowed" : "pointer",
                    fontWeight: 700,
                    minWidth: 140,
                  }}
                >
                  Excel
                </button>
              </div>
              {exportLoading && (
                <div
                  style={{
                    textAlign: "center",
                    marginTop: 20,
                    color: "#666",
                    fontWeight: 500,
                  }}
                >
                  Preparing export...
                </div>
              )}
            </div>
          </div>
        )}

        {/* Status cards are now immediately above the table */}
        {/* Status cards row styled and animated like TaskBoard/MyTask */}
        <div className="status-cards-row">
          {statusSummary.map((card) => (
            <div
              key={card.label}
              className={`status-card${selectedStatus === card.label ? " selected" : ""
                }`}
              style={{
                background: card.color,
                cursor: "pointer",
                ...(selectedStatus === card.label
                  ? { "--status-glow": card.color }
                  : {}),
              }}
              onClick={() => setSelectedStatus(card.label)}
            >
              <div className="status-label">{card.label}</div>
              <div className="status-count">
                {statusCounts[card.label] || 0}
              </div>
            </div>
          ))}
        </div>

        {/* Selection Summary */}
        {selectedTasks.length > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "14px 18px",
              background: "linear-gradient(0deg, #eef9f0, #eef9f0)",
              border: "1px solid #b7e1c1",
              borderRadius: "12px",
              marginTop: "8px",
              marginBottom: "12px",
              boxShadow: "0 6px 20px rgba(46, 125, 50, 0.08)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                color: "#2e7d32",
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  background: "#2e7d32",
                  color: "#fff",
                  fontSize: 14,
                  boxShadow: "0 2px 8px rgba(46,125,50,0.25)",
                }}
              >
                ✓
              </span>
              <span style={{ fontSize: "0.98rem" }}>
                {selectedTasks.length} task
                {selectedTasks.length !== 1 ? "s" : ""} selected
              </span>
            </div>
            <button
              onClick={() => {
                setSelectedTasks([]);
                setSelectAll(false);
              }}
              style={{
                background: "transparent",
                border: "1.5px solid #2e7d32",
                color: "#2e7d32",
                padding: "8px 14px",
                borderRadius: "999px",
                cursor: "pointer",
                fontSize: "0.85rem",
                fontWeight: 700,
                transition: "all 0.2s ease",
                letterSpacing: 0.2,
              }}
              onMouseOver={(e) => {
                e.target.style.background = "#2e7d32";
                e.target.style.color = "#fff";
                e.target.style.transform = "translateY(-1px)";
              }}
              onMouseOut={(e) => {
                e.target.style.background = "transparent";
                e.target.style.color = "#2e7d32";
                e.target.style.transform = "translateY(0)";
              }}
            >
              Clear Selection
            </button>
          </div>
        )}

        <div className="taskboard-table-wrapper">
          <table className="taskboard-table">
            <thead>
              <tr>
                <th style={{ width: "50px", textAlign: "center" }}>
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={handleSelectAll}
                    style={{
                      width: "16px",
                      height: "16px",
                      cursor: "pointer",
                      accentColor: "#7b6ef6",
                    }}
                  />
                </th>
                <th>S. No.</th>
                <th>Task Name</th>
                <th>Target End Date</th>
                <th>Priority</th>
                <th>Ageing</th>
                <th>Status</th>
                <th>Given To</th>
                <th>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {isTaskReloading ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: "center", padding: "24px" }}>
                    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "10px" }}>
                      <div className="table-loader" />
                      <span>Loading Tasks...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: "center" }}>
                    No data available in table
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task, idx) => {
                  const { label: displayStatus, normalized } =
                    resolveAggregatedDisplayStatus(task, resolveStatusLabel);
                  const statusBadgeKey = badgeClassLookup[normalized] || "Pending";
                  const statusTooltip = formatStatusBreakdownTooltip(
                    task,
                    resolveStatusLabel
                  );
                  const ageingDisplay = resolveAgeingDisplayString(task);

                  return (
                    <tr
                      key={task.id}
                      data-task-row={task.id}
                      className={`taskboard-row${String(task.id) === String(highlightTaskId)
                        ? " taskboard-row--highlight"
                        : ""
                        }`}
                    >
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={selectedTasks.includes(task.id)}
                          onChange={() => handleTaskSelect(task.id)}
                          style={{
                            width: "16px",
                            height: "16px",
                            cursor: "pointer",
                            accentColor: "#7b6ef6",
                          }}
                        />
                      </td>
                      <td>{idx + 1}</td>
                      <td>
                        <b>{(task.title || "").toUpperCase()}</b>
                      </td>
                      <td>{formatDate(task.due_date)}</td>
                      <td>{task.priority || ""}</td>
                      <td>
                        {ageingDisplay}
                      </td>
                      <td>
                        <span
                          className={`taskboard-status-badge ${statusBadgeKey}`}
                          title={statusTooltip || undefined}
                        >
                          {displayStatus}
                        </span>
                      </td>
                      <td>
                        <div>
                          {(task.displayGivenToName &&
                            task.displayGivenToName.trim()) ||
                            `${task.FirstName || ""} ${task.LastName || ""}`
                              .replace(/\s+/g, " ")
                              .trim() ||
                            "-"}
                        </div>
                        <div className="taskboard-email">
                          {task.displayGivenToEmail || task.email || ""}
                        </div>
                        {task.hasMultipleAssignees &&
                          task.assigneeSummary?.names?.length > 1 && (
                            <div
                              style={{
                                color: "#6b7280",
                                fontSize: "0.75rem",
                                marginTop: 4,
                              }}
                            >
                              {task.assigneeSummary.names.slice(0, 3).join(", ")}
                              {task.assigneeSummary.total > 3
                                ? `, +${task.assigneeSummary.total - 3
                                } more`
                                : ""}
                            </div>
                          )}
                      </td>
                      <td>
                        <button
                          className="taskboard-view-btn"
                          onClick={() => {
                            setSelectedTask(task);
                            setShowDetails(true);
                          }}
                        >
                          <FaEye />
                        </button>
                      </td>
                      <td>
                        <button
                          className="taskboard-action-btn"
                          style={{
                            background: "#fff",
                            border: "1px solid #e0e0e0",
                            borderRadius: "12px",
                            width: 42,
                            height: 37,
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            transition: "background 0.18s",
                          }}
                          onMouseOver={(e) =>
                            (e.currentTarget.style.background = "#f5f5f5")
                          }
                          onMouseOut={(e) =>
                            (e.currentTarget.style.background = "#fff")
                          }
                          onClick={() => handleActionClick(task)}
                        >
                          <img
                            src={require("../assets/action.png")}
                            alt="Action"
                            style={{ width: 17, height: 17 }}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Task;
