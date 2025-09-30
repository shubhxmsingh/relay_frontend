import React, { useState, useEffect } from "react";
import {
  FaEye,
  FaDownload,
  FaFileCsv,
  FaFileExcel,
  FaFileCode,
} from "react-icons/fa";
import "./TaskBoard.css";
import TaskDetailsModal from "./TaskDetailsModal";
import EditTaskModal from "./EditTaskModal";
import SuccessPopup from "./SuccessPopup";
import Select from "react-select";
import getApiUrl from "../utils/api";

const statusCards = [
  { label: "All", color: "#7b6ef6" },
  { label: "Pending", color: "#a259e6" },
  { label: "Planned", color: "#4fc3f7" },
  { label: "WIP", color: "#ff9800" },
  { label: "Completed", color: "#4caf50" },
  { label: "Hold", color: "#b0bec5" },
  { label: "Overaging", color: "#f48fb1" },
  { label: "Delegated", color: "#ffb300" },
  { label: "Reopen", color: "#90a4ae" },
];

function calculateAgeingDisplay(createdAt) {
  if (!createdAt) return "";
  const nowMs = Date.now();
  let ms;
  if (createdAt instanceof Date) {
    ms = nowMs - createdAt.getTime();
  } else {
    const raw = String(createdAt);
  const hasTz = /([zZ])|([+-]\d\d:?\d\d)/.test(raw);
    const baseStr = /[T]/.test(raw) ? raw : raw.replace(" ", "T");
    // Assume UTC when no timezone info is present
    let parsed = hasTz ? Date.parse(baseStr) : Date.parse(baseStr + "Z");
    if (isNaN(parsed)) return "";
    ms = nowMs - parsed;
  }
  // Apply global offset of +19800 seconds (~5h30m) to account for UTC vs IST skew
  ms += 19800 * 1000;
  if (ms < 0) ms = 0;

  const seconds = Math.floor(ms / 1000);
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

const TaskBoard = () => {
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [tasks, setTasks] = useState([]);
  const [, setNowTick] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionTask, setActionTask] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [employees, setEmployees] = useState([]);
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
  const [userId, setUserId] = useState(null);
  const [selectedStatusOption, setSelectedStatusOption] = useState(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [statusRemark, setStatusRemark] = useState("");
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [bulkCompleteLoading, setBulkCompleteLoading] = useState(false);
  const [showBulkCompleteModal, setShowBulkCompleteModal] = useState(false);
  const [bulkCompleteTasks, setBulkCompleteTasks] = useState([]);

  useEffect(() => {
    fetch(getApiUrl("api/auth/me"), {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user)
          setUserId(data.user.userId || data.user.id || data.user.sub);
      });

    if (!userId) return;
    fetch(getApiUrl(`api/task/myTask/${userId}`), { credentials: "include" })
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
        setTasks(tasksArr);
      })
      .catch(() => setTasks([]));

    // Fetch employees for edit modal
    fetch(getApiUrl("api/auth/employees"))
      .then((res) => res.json())
      .then((data) => {
        setEmployees(data);
      })
      .catch((err) => {
        console.error("Error fetching employees:", err);
        setEmployees([]);
      });
  }, [userId]);

  // Re-render every second to keep ageing live (seconds -> minutes etc.)
  useEffect(() => {
    const id = setInterval(() => setNowTick((t) => (t + 1) % 1_000_000), 1000);
    return () => clearInterval(id);
  }, []);

  // Enhanced filtering with search
  const filteredTasks = React.useMemo(() => {
    let filtered =
      selectedStatus === "All"
        ? tasks
        : tasks.filter(
            (task) =>
              (task.status || "").toLowerCase() === selectedStatus.toLowerCase()
          );

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (task) =>
          (task.title || task.name || "").toLowerCase().includes(query) ||
          (task.description || "").toLowerCase().includes(query) ||
          (task.GivenByFirstName || task.FirstName || "")
            .toLowerCase()
            .includes(query) ||
          (task.GivenByLastName || task.LastName || "")
            .toLowerCase()
            .includes(query) ||
          (task.GivenByEmail || task.email || "")
            .toLowerCase()
            .includes(query) ||
          (task.status || "").toLowerCase().includes(query) ||
          (task.priority || "").toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [tasks, selectedStatus, searchQuery]);

  // Handle action button click
  const handleActionClick = (task) => {
    setActionTask(task);
    setSelectedStatusOption({ value: task.status, label: task.status });
    setUpdateLoading(false);
    setUpdateError("");
    setStatusRemark("");
    setShowActionModal(true);
  };

  const handleCloseActionModal = () => {
    setShowActionModal(false);
    setActionTask(null);
    setSelectedStatusOption(null);
    setStatusRemark("");
    setUpdateError("");
  };

  // Handle edit task
  const handleEditTask = () => {
    setEditTask(actionTask);
    setShowEditModal(true);
    setShowActionModal(false);
    setActionTask(null);
  };

  // Handle delete task
  const handleDeleteTask = () => {
    if (!actionTask) return;
    // Optimistic UI update
    const prevTasks = [...tasks];
    setTasks(tasks.filter((task) => task.id !== actionTask.id));
    setShowActionModal(false);
    setActionTask(null);
    showSuccessOnce("Task deleted successfully!");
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
          alert("Failed to delete task.");
          setShowSuccess(false);
        }
      })
      .catch((err) => {
        setTasks(prevTasks);
        alert("Failed to delete task.");
        setShowSuccess(false);
      });
  };

  // Handle task updated
  const handleTaskUpdated = () => {
    showSuccessOnce("Task updated successfully!");
    // Refresh tasks list
    fetch(getApiUrl(`api/task/myTask/${userId}`), { credentials: "include" })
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
        setTasks(tasksArr);
      })
      .catch((err) => {
        console.error("Error refreshing tasks:", err);
      });
  };

  // Export functions
  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) {
      alert("No data to export!");
      return;
    }

    // Define CSV headers
    const headers = [
      "S. No.",
      "Task Name",
      "Description",
      "Status",
      "Priority",
      "Target Date",
      "Created Date",
      "Ageing",
      "Given By",
      "Given By Email",
      "Assigned To",
      "Project",
      "Department",
    ];

    // Prepare CSV data
    const csvData = data.map((task, index) => [
      index + 1,
      task.title || task.name || "",
      task.description || "",
      task.status || "",
      task.priority || "",
      task.due_date ? new Date(task.due_date).toLocaleDateString() : "",
      task.created_at ? new Date(task.created_at).toLocaleDateString() : "",
      calculateAgeingDisplay(task.created_at, task.status),
      `${task.GivenByFirstName || ""} ${task.GivenByLastName || ""}`.trim() ||
        `${task.FirstName || ""} ${task.LastName || ""}`.trim() ||
        task.givenBy ||
        "",
      task.GivenByEmail || task.email || task.givenByEmail || "",
      task.assigned_to || "",
      task.project || "",
      task.department || "",
    ]);

    // Create CSV content
    const csvContent = [
      headers.join(","),
      ...csvData.map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    // Create and download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToExcel = async (data, filename) => {
    if (!data || data.length === 0) {
      alert("No data to export!");
      return;
    }

    try {
      // Dynamic import of xlsx library
      const XLSX = await import("xlsx");

      // Prepare data for Excel
      const excelData = data.map((task, index) => ({
        "S. No.": index + 1,
        "Task Name": task.title || task.name || "",
        Description: task.description || "",
        Status: task.status || "",
        Priority: task.priority || "",
        "Target Date": task.due_date
          ? new Date(task.due_date).toLocaleDateString()
          : "",
        "Created Date": task.created_at
          ? new Date(task.created_at).toLocaleDateString()
          : "",
        Ageing: calculateAgeingDisplay(task.created_at, task.status),
        "Given By":
          `${task.GivenByFirstName || ""} ${
            task.GivenByLastName || ""
          }`.trim() ||
          `${task.FirstName || ""} ${task.LastName || ""}`.trim() ||
          task.givenBy ||
          "",
        "Given By Email":
          task.GivenByEmail || task.email || task.givenByEmail || "",
        "Assigned To": task.assigned_to || "",
        Project: task.project || "",
        Department: task.department || "",
      }));

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(excelData);

      // Auto-size columns
      const columnWidths = Object.keys(excelData[0]).map((key) => ({
        wch: Math.max(
          key.length,
          ...excelData.map((row) => String(row[key]).length)
        ),
      }));
      worksheet["!cols"] = columnWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");

      // Generate and download file
      XLSX.writeFile(workbook, `${filename}.xlsx`);
    } catch (error) {
      console.error("Excel export failed:", error);
      alert("Excel export failed. Please try CSV export instead.");
    }
  };

  const exportToJSON = (data, filename) => {
    if (!data || data.length === 0) {
      alert("No data to export!");
      return;
    }

    // Prepare JSON data with better formatting
    const jsonData = {
      exportInfo: {
        exportedAt: new Date().toISOString(),
        totalTasks: data.length,
        status: selectedStatus,
        searchQuery: searchQuery || null,
        filters: {
          status: selectedStatus,
          search: searchQuery || null,
        },
      },
      tasks: data.map((task, index) => ({
        serialNumber: index + 1,
        taskName: task.title || task.name || "",
        description: task.description || "",
        status: task.status || "",
        priority: task.priority || "",
        targetDate: task.due_date
          ? new Date(task.due_date).toLocaleDateString()
          : "",
        createdDate: task.created_at
          ? new Date(task.created_at).toLocaleDateString()
          : "",
        ageing: calculateAgeingDisplay(task.created_at, task.status),
        givenBy:
          `${task.GivenByFirstName || ""} ${
            task.GivenByLastName || ""
          }`.trim() ||
          `${task.FirstName || ""} ${task.LastName || ""}`.trim() ||
          task.givenBy ||
          "",
        givenByEmail:
          task.GivenByEmail || task.email || task.givenByEmail || "",
        assignedTo: task.assigned_to || "",
        project: task.project || "",
        department: task.department || "",
        rawData: task, // Include original task data for reference
      })),
    };

    // Create and download file
    const blob = new Blob([JSON.stringify(jsonData, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}.json`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle select all
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedTasks([]);
      setSelectAll(false);
    } else {
      setSelectedTasks(filteredTasks.map((task) => task.id));
      setSelectAll(true);
    }
  };

  // Handle individual task selection
  const handleTaskSelect = (taskId) => {
    if (selectedTasks.includes(taskId)) {
      setSelectedTasks(selectedTasks.filter((id) => id !== taskId));
      setSelectAll(false);
    } else {
      const newSelected = [...selectedTasks, taskId];
      setSelectedTasks(newSelected);
      if (newSelected.length === filteredTasks.length) {
        setSelectAll(true);
      }
    }
  };

  // Get data to export (selected tasks or all filtered tasks)
  const getExportData = () => {
    if (selectedTasks.length > 0) {
      return filteredTasks.filter((task) => selectedTasks.includes(task.id));
    }
    return filteredTasks;
  };

  // Handle bulk complete
  const handleBulkComplete = () => {
    if (selectedTasks.length === 0) {
      alert("Please select tasks to complete!");
      return;
    }

    const tasksToComplete = filteredTasks.filter((task) =>
      selectedTasks.includes(task.id)
    );
    const incompleteTasks = tasksToComplete.filter(
      (task) => task.status !== "Completed"
    );

    if (incompleteTasks.length === 0) {
      alert("All selected tasks are already completed!");
      return;
    }

    setBulkCompleteTasks(incompleteTasks);
    setShowBulkCompleteModal(true);
  };

  // Execute bulk complete
  const executeBulkComplete = async () => {
    setBulkCompleteLoading(true);
    setShowBulkCompleteModal(false);

    // Optimistic UI update
    const prevTasks = [...tasks];
    setTasks(
      tasks.map((task) =>
        selectedTasks.includes(task.id) && task.status !== "Completed"
          ? { ...task, status: "Completed" }
          : task
      )
    );

    // Clear selection
    setSelectedTasks([]);
    setSelectAll(false);

    try {
      // Update each task status to completed
      const updatePromises = bulkCompleteTasks.map((task) =>
        fetch(getApiUrl(`api/task/${task.id}`), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...task,
            status: "Completed",
            currentUserId: userId,
          }),
          credentials: "include",
        })
      );

      const results = await Promise.all(updatePromises);
      const failedUpdates = results.filter((res) => !res.ok);

      if (failedUpdates.length > 0) {
        // Revert UI if any updates failed
        setTasks(prevTasks);
        alert(
          `Failed to complete ${failedUpdates.length} task(s). Please try again.`
        );
        return;
      }

      showSuccessOnce(
        `${bulkCompleteTasks.length} task(s) marked as completed successfully!`
      );
    } catch (error) {
      // Revert UI on error
      setTasks(prevTasks);
      console.error("Bulk complete failed:", error);
      alert("Failed to complete tasks. Please try again.");
    } finally {
      setBulkCompleteLoading(false);
    }
  };

  const handleExport = (format) => {
    setExportLoading(true);

    // Get data to export based on selection or filters
    const dataToExport = getExportData();

    if (dataToExport.length === 0) {
      alert("No data to export for the current selection!");
      setExportLoading(false);
      return;
    }

    // Create filename with selection info
    let filename = `MyTasks_${
      selectedTasks.length > 0 ? "Selected" : selectedStatus
    }`;
    if (searchQuery) {
      filename += `_Search_${searchQuery.replace(/[^a-zA-Z0-9]/g, "_")}`;
    }
    if (selectedTasks.length > 0) {
      filename += `_${selectedTasks.length}Tasks`;
    }
    filename += `_${new Date().toISOString().split("T")[0]}`;

    try {
      if (format === "csv") {
        exportToCSV(dataToExport, filename);
      } else if (format === "excel") {
        exportToExcel(dataToExport, filename);
      } else if (format === "json") {
        exportToJSON(dataToExport, filename);
      }

      showSuccessOnce(`Data exported successfully as ${format.toUpperCase()}!`);
      setShowExportModal(false);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Export failed. Please try again.");
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <div className="taskboard">
      <TaskDetailsModal
        open={showDetails}
        onClose={() => setShowDetails(false)}
        task={selectedTask}
        showGivenBy={true}
      />
      <EditTaskModal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        onTaskUpdated={handleTaskUpdated}
        task={editTask}
        employees={employees}
      />
      {showSuccess && (
        <SuccessPopup
          message={successMessage}
          onClose={() => setShowSuccess(false)}
        />
      )}

      {/* Bulk Complete Confirmation Modal */}
      {showBulkCompleteModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "500px",
              width: "90%",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
              animation: "fadeInModal 0.3s ease-out",
            }}
          >
            <h3
              style={{
                margin: "0 0 16px 0",
                color: "#22223b",
                fontSize: "1.2rem",
                fontWeight: 700,
              }}
            >
              Confirm Bulk Complete
            </h3>
            <p
              style={{
                margin: "0 0 20px 0",
                color: "#666",
                fontSize: "0.95rem",
                lineHeight: 1.5,
              }}
            >
              Are you sure you want to mark{" "}
              <strong>{bulkCompleteTasks.length} task(s)</strong> as completed?
            </p>

            <div
              style={{
                background: "#f8f9fa",
                border: "1px solid #e9ecef",
                borderRadius: "8px",
                padding: "12px",
                marginBottom: "20px",
                maxHeight: "200px",
                overflowY: "auto",
              }}
            >
              <div
                style={{
                  fontSize: "0.85rem",
                  color: "#666",
                  marginBottom: "8px",
                  fontWeight: 600,
                }}
              >
                Tasks to be completed:
              </div>
              {bulkCompleteTasks.slice(0, 5).map((task, index) => (
                <div
                  key={task.id}
                  style={{
                    fontSize: "0.8rem",
                    color: "#333",
                    padding: "4px 0",
                    borderBottom:
                      index < Math.min(5, bulkCompleteTasks.length - 1)
                        ? "1px solid #eee"
                        : "none",
                  }}
                >
                  • {task.title || task.name || "Untitled Task"}
                </div>
              ))}
              {bulkCompleteTasks.length > 5 && (
                <div
                  style={{
                    fontSize: "0.8rem",
                    color: "#666",
                    fontStyle: "italic",
                    padding: "4px 0",
                  }}
                >
                  ... and {bulkCompleteTasks.length - 5} more task(s)
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={() => setShowBulkCompleteModal(false)}
                style={{
                  padding: "10px 20px",
                  border: "1px solid #ddd",
                  borderRadius: "6px",
                  background: "#fff",
                  color: "#666",
                  cursor: "pointer",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                  transition: "all 0.2s",
                }}
                onMouseOver={(e) => {
                  e.target.style.background = "#f5f5f5";
                  e.target.style.borderColor = "#ccc";
                }}
                onMouseOut={(e) => {
                  e.target.style.background = "#fff";
                  e.target.style.borderColor = "#ddd";
                }}
              >
                Cancel
              </button>
              <button
                onClick={executeBulkComplete}
                disabled={bulkCompleteLoading}
                style={{
                  padding: "10px 20px",
                  border: "none",
                  borderRadius: "6px",
                  background: bulkCompleteLoading ? "#ccc" : "#4caf50",
                  color: "#fff",
                  cursor: bulkCompleteLoading ? "not-allowed" : "pointer",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  transition: "all 0.2s",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
                onMouseOver={(e) => {
                  if (!bulkCompleteLoading) {
                    e.target.style.background = "#45a049";
                  }
                }}
                onMouseOut={(e) => {
                  if (!bulkCompleteLoading) {
                    e.target.style.background = "#4caf50";
                  }
                }}
              >
                {bulkCompleteLoading ? (
                  <>
                    <span
                      className="spinner"
                      style={{
                        width: 16,
                        height: 16,
                        border: "2px solid #fff",
                        borderTop: "2px solid #4caf50",
                        borderRadius: "50%",
                        display: "inline-block",
                        animation: "spin 0.7s linear infinite",
                      }}
                    ></span>
                    Completing...
                  </>
                ) : (
                  "Complete Tasks"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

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
                Export Task Data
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
                onMouseOut={(e) => (e.currentTarget.style.background = "none")}
                onClick={() => setShowExportModal(false)}
              >
                ×
              </button>
            </div>

            <div
              className="export-modal-content"
              style={{
                marginBottom: 20,
                color: "#444",
                fontSize: "1rem",
                fontWeight: 500,
              }}
            >
              <p
                style={{
                  margin: "0 0 18px 0",
                  color: "#6c6c80",
                  fontWeight: 500,
                }}
              >
                Export{" "}
                {selectedTasks.length > 0
                  ? `${selectedTasks.length} selected`
                  : selectedStatus === "All"
                  ? "all"
                  : selectedStatus.toLowerCase()}{" "}
                tasks ({getExportData().length} tasks)
                {searchQuery && (
                  <span style={{ color: "#7b6ef6", fontWeight: 600 }}>
                    {" "}
                    • Filtered by search: "{searchQuery}"
                  </span>
                )}
                {selectedTasks.length > 0 && (
                  <span style={{ color: "#4caf50", fontWeight: 600 }}>
                    {" "}
                    • {selectedTasks.length} tasks selected
                  </span>
                )}
              </p>

              <div
                className="export-options"
                style={{ display: "flex", flexDirection: "column", gap: 15 }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                    justifyContent: "center",
                  }}
                >
                  <button
                    style={{
                      padding: "16px 20px",
                      borderRadius: 12,
                      background: "#4caf50",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: "1.1rem",
                      border: "none",
                      cursor: exportLoading ? "not-allowed" : "pointer",
                      opacity: exportLoading ? 0.6 : 1,
                      transition: "all 0.2s",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 12,
                      boxShadow: "0 4px 16px rgba(76, 175, 80, 0.3)",
                      minWidth: "140px",
                    }}
                    disabled={exportLoading}
                    onClick={() => handleExport("csv")}
                  >
                    <FaFileCsv size={20} /> CSV
                  </button>
                  <button
                    style={{
                      padding: "16px 20px",
                      borderRadius: 12,
                      background: "#2196f3",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: "1.1rem",
                      border: "none",
                      cursor: exportLoading ? "not-allowed" : "pointer",
                      opacity: exportLoading ? 0.6 : 1,
                      transition: "all 0.2s",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 12,
                      boxShadow: "0 4px 16px rgba(33, 150, 243, 0.3)",
                      minWidth: "140px",
                    }}
                    disabled={exportLoading}
                    onClick={() => handleExport("excel")}
                  >
                    <FaFileExcel size={20} /> Excel
                  </button>
                  <button
                    style={{
                      padding: "16px 20px",
                      borderRadius: 12,
                      background: "#ff9800",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: "1.1rem",
                      border: "none",
                      cursor: exportLoading ? "not-allowed" : "pointer",
                      opacity: exportLoading ? 0.6 : 1,
                      transition: "all 0.2s",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 12,
                      boxShadow: "0 4px 16px rgba(255, 152, 0, 0.3)",
                      minWidth: "140px",
                    }}
                    disabled={exportLoading}
                    onClick={() => handleExport("json")}
                  >
                    <FaFileCode size={20} /> JSON
                  </button>
                </div>
                {selectedTasks.length === 0 && (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "12px",
                      background: "#f8f9fa",
                      borderRadius: "8px",
                      border: "1px solid #e9ecef",
                      fontSize: "0.9rem",
                      color: "#666",
                    }}
                  >
                    💡 Tip: Use checkboxes to select specific tasks for export,
                    or export all filtered results
                  </div>
                )}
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
                  <div
                    className="spinner"
                    style={{
                      width: 24,
                      height: 24,
                      border: "3px solid #f3f3f3",
                      borderTop: "3px solid #7b6ef6",
                      borderRadius: "50%",
                      display: "inline-block",
                      animation: "spin 0.7s linear infinite",
                      marginBottom: 10,
                    }}
                  ></div>
                  Preparing export...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Modal */}
      {showActionModal && (
        <div
          className="action-modal-overlay"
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
          onClick={() => setShowActionModal(false)}
        >
          <div
            className="action-modal"
            style={{
              background: "#fff",
              borderRadius: 18,
              boxShadow: "0 8px 32px rgba(60,60,120,0.18)",
              minWidth: 340,
              maxWidth: 400,
              width: "90%",
              padding: "32px 28px 28px 28px",
              position: "relative",
              animation: "fadeInModal 0.3s cubic-bezier(.4,2,.6,1)",
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="action-modal-header"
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
                Change Task Status
              </h3>
              <button
                className="action-modal-close"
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
                onMouseOut={(e) => (e.currentTarget.style.background = "none")}
                onClick={handleCloseActionModal}
              >
                ×
              </button>
            </div>
            <div
              className="action-modal-content"
              style={{
                marginBottom: 10,
                color: "#444",
                fontSize: "1rem",
                fontWeight: 500,
              }}
            >
              <p
                style={{
                  margin: "0 0 18px 0",
                  color: "#6c6c80",
                  fontWeight: 500,
                }}
              >
                Select a new status for this task:
              </p>
              <div
                className="action-modal-buttons"
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <Select
                  value={selectedStatusOption}
                  onChange={setSelectedStatusOption}
                  options={[
                    { value: "Pending", label: "Pending" },
                    { value: "Planned", label: "Planned" },
                    { value: "WIP", label: "WIP" },
                    { value: "Completed", label: "Completed" },
                    { value: "Hold", label: "Hold" },
                    { value: "Overaging", label: "Overaging" },
                    { value: "Delegated", label: "Delegated" },
                    { value: "Reopen", label: "Reopen" },
                  ]}
                  placeholder="Select status"
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      borderRadius: 8,
                      borderColor: state.isFocused ? "#7b6ef6" : "#d3d3e7",
                      boxShadow: state.isFocused ? "0 0 0 2px #e0e7ff" : "none",
                      padding: "2px 2px",
                      fontWeight: 600,
                      fontSize: "1.08rem",
                      background: "#f8f8fa",
                      minHeight: 48,
                      cursor: "pointer",
                    }),
                    option: (base, state) => ({
                      ...base,
                      background: state.isSelected
                        ? "#7b6ef6"
                        : state.isFocused
                        ? "#ede9fe"
                        : "#fff",
                      color: state.isSelected ? "#fff" : "#22223b",
                      fontWeight: state.isSelected ? 700 : 500,
                      fontSize: "1.08rem",
                      cursor: "pointer",
                    }),
                    menu: (base) => ({
                      ...base,
                      borderRadius: 8,
                      boxShadow: "0 8px 32px rgba(60,60,120,0.18)",
                      zIndex: 9999,
                    }),
                  }}
                />
                {selectedStatusOption?.value && (
                  <div>
                    <textarea
                      value={statusRemark}
                      onChange={(e) => setStatusRemark(e.target.value)}
                      placeholder={`Add remark for ${selectedStatusOption.value} status`}
                      rows={3}
                      maxLength={2000}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid #d3d3e7",
                        background: "#fafafa",
                        fontSize: "0.95rem",
                        outline: "none",
                      }}
                    />
                    <div
                      style={{
                        fontSize: "0.8rem",
                        color: "#666",
                        textAlign: "right",
                        marginTop: "4px",
                      }}
                    >
                      {statusRemark.length}/2000 characters
                    </div>
                  </div>
                )}
                <button
                  style={{
                    marginTop: 12,
                    padding: "12px 0",
                    borderRadius: 8,
                    background: "#7b6ef6",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: "1.08rem",
                    border: "none",
                    cursor:
                      selectedStatusOption &&
                      selectedStatusOption.value !== actionTask?.status &&
                      !updateLoading
                        ? "pointer"
                        : "not-allowed",
                    opacity:
                      selectedStatusOption &&
                      selectedStatusOption.value !== actionTask?.status &&
                      !updateLoading
                        ? 1
                        : 0.6,
                    transition: "background 0.2s, opacity 0.2s",
                    boxShadow: "0 2px 8px rgba(60,60,120,0.08)",
                    position: "relative",
                  }}
                  disabled={
                    !selectedStatusOption ||
                    selectedStatusOption.value === actionTask?.status ||
                    updateLoading
                  }
                  onClick={async () => {
                    if (
                      !selectedStatusOption ||
                      selectedStatusOption.value === actionTask?.status ||
                      updateLoading
                    )
                      return;
                    setUpdateLoading(true);
                    setUpdateError("");
                    const newStatus = selectedStatusOption.value;

                    // Optimistically update UI
                    const prevTasks = [...tasks];
                    setTasks(
                      tasks.map((t) =>
                        t.id === actionTask.id ? { ...t, status: newStatus } : t
                      )
                    );
                    setShowActionModal(false);
                    setActionTask(null);
                    showSuccessOnce("Task status updated successfully!");
                    try {
                      const requestBody = {
                        ...actionTask,
                        status: newStatus,
                        currentUserId: userId,
                        statusRemark: statusRemark || undefined,
                      };

                      const res = await fetch(
                        getApiUrl(`api/task/${actionTask.id}`),
                        {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(requestBody),
                          credentials: "include",
                        }
                      );
                      if (!res.ok) {
                        throw new Error("Failed to update status");
                      }
                    } catch (err) {
                      // Revert UI and show error
                      setTasks(prevTasks);
                      setSuccessMessage("");
                      setShowSuccess(false);
                      setUpdateError(
                        "Failed to update status. Please try again."
                      );
                    } finally {
                      setUpdateLoading(false);
                      setStatusRemark(""); // Reset statusRemark after update
                    }
                  }}
                >
                  {updateLoading ? (
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      <span
                        className="spinner"
                        style={{
                          width: 18,
                          height: 18,
                          border: "2.5px solid #fff",
                          borderTop: "2.5px solid #7b6ef6",
                          borderRadius: "50%",
                          display: "inline-block",
                          animation: "spin 0.7s linear infinite",
                        }}
                      ></span>
                      Updating...
                    </span>
                  ) : (
                    "Update"
                  )}
                </button>
                {updateError && (
                  <div style={{ color: "red", marginTop: 8, fontWeight: 500 }}>
                    {updateError}
                  </div>
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    marginTop: 12,
                  }}
                >
                  <button
                    type="button"
                    onClick={handleEditTask}
                    style={{
                      flex: 1,
                      border: "1px solid #d3d3e7",
                      borderRadius: 8,
                      background: "#f8f8fa",
                      color: "#343a40",
                      fontWeight: 600,
                      padding: "10px 0",
                      cursor: actionTask ? "pointer" : "not-allowed",
                      opacity: actionTask ? 1 : 0.6,
                    }}
                    disabled={!actionTask}
                  >
                    Edit Task
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteTask}
                    style={{
                      flex: 1,
                      border: "1px solid #f3d1d1",
                      borderRadius: 8,
                      background: "#ffe5e5",
                      color: "#c92a2a",
                      fontWeight: 600,
                      padding: "10px 0",
                      cursor: actionTask ? "pointer" : "not-allowed",
                      opacity: actionTask ? 1 : 0.6,
                    }}
                    disabled={!actionTask}
                  >
                    Delete Task
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="taskboard-header">
        <h2>My Task</h2>
        <div className="taskboard-header-actions">
          <button
            className="taskboard-btn"
            onClick={handleBulkComplete}
            disabled={selectedTasks.length === 0 || bulkCompleteLoading}
            style={{
              background: "#dc3545",
              opacity:
                selectedTasks.length === 0 || bulkCompleteLoading ? 0.6 : 1,
              cursor:
                selectedTasks.length === 0 || bulkCompleteLoading
                  ? "not-allowed"
                  : "pointer",
              transition: "all 0.2s",
            }}
            onMouseOver={(e) => {
              if (selectedTasks.length > 0 && !bulkCompleteLoading) {
                e.target.style.background = "#c82333";
                e.target.style.transform = "translateY(-1px)";
              }
            }}
            onMouseOut={(e) => {
              if (selectedTasks.length > 0 && !bulkCompleteLoading) {
                e.target.style.background = "#dc3545";
                e.target.style.transform = "translateY(0)";
              }
            }}
          >
            {bulkCompleteLoading ? (
              <span
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <span
                  className="spinner"
                  style={{
                    width: 16,
                    height: 16,
                    border: "2px solid #fff",
                    borderTop: "2px solid #7b6ef6",
                    borderRadius: "50%",
                    display: "inline-block",
                    animation: "spin 0.7s linear infinite",
                  }}
                ></span>
                Completing...
              </span>
            ) : (
              `Bulk Complete ${
                selectedTasks.length > 0 ? `(${selectedTasks.length})` : ""
              }`
            )}
          </button>
          <button
            className="taskboard-btn"
            onClick={() => setShowExportModal(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              transition: "all 0.2s",
              background: "#dc3545",
            }}
            onMouseOver={(e) => {
              e.target.style.background = "#c82333";
              e.target.style.transform = "translateY(-1px)";
            }}
            onMouseOut={(e) => {
              e.target.style.background = "#dc3545";
              e.target.style.transform = "translateY(0)";
            }}
          >
            <FaDownload size={14} />
            Export Data
          </button>
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <input
              className="taskboard-search"
              type="text"
              placeholder="Search tasks, names, emails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                minWidth: "200px",
                padding: "8px 12px",
                paddingRight: searchQuery ? "40px" : "12px",
                border: "1px solid #ddd",
                borderRadius: "6px",
                fontSize: "0.9rem",
                outline: "none",
                transition: "all 0.2s",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#7b6ef6";
                e.target.style.boxShadow = "0 0 0 2px rgba(123, 110, 246, 0.1)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "#ddd";
                e.target.style.boxShadow = "none";
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                style={{
                  position: "absolute",
                  right: "8px",
                  background: "none",
                  border: "none",
                  color: "#999",
                  cursor: "pointer",
                  padding: "4px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "16px",
                  transition: "all 0.2s",
                }}
                onMouseOver={(e) => {
                  e.target.style.background = "#f0f0f0";
                  e.target.style.color = "#666";
                }}
                onMouseOut={(e) => {
                  e.target.style.background = "none";
                  e.target.style.color = "#999";
                }}
                title="Clear search"
              >
                ×
              </button>
            )}
          </div>
          {(searchQuery || selectedStatus !== "All") && (
            <div
              style={{
                fontSize: "0.8rem",
                color: "#666",
                marginTop: "4px",
                fontWeight: 500,
                textAlign: "center",
                padding: "4px 8px",
                background: "#f8f9fa",
                borderRadius: "4px",
                border: "1px solid #e9ecef",
              }}
            >
              Showing {filteredTasks.length} of {tasks.length} tasks
              {searchQuery && ` matching "${searchQuery}"`}
              {selectedStatus !== "All" && ` with status "${selectedStatus}"`}
            </div>
          )}
        </div>
      </div>

      <div className="status-cards-row">
        {statusCards.map((card) => (
          <div
            key={card.label}
            className={`status-card${
              selectedStatus === card.label ? " selected" : ""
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
              {card.label === "All"
                ? Array.isArray(tasks)
                  ? tasks.length
                  : 0
                : Array.isArray(tasks)
                ? tasks.filter((task) => task.status === card.label).length
                : 0}
            </div>
          </div>
        ))}
      </div>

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
            <div
              style={{ display: "flex", flexDirection: "column", gap: "2px" }}
            >
              <span style={{ fontSize: "0.98rem" }}>
                {selectedTasks.length} task
                {selectedTasks.length !== 1 ? "s" : ""} selected
              </span>
              {(() => {
                const tasksToComplete = filteredTasks.filter((task) =>
                  selectedTasks.includes(task.id)
                );
                const incompleteTasks = tasksToComplete.filter(
                  (task) => task.status !== "Completed"
                );
                if (incompleteTasks.length !== selectedTasks.length) {
                  return (
                    <span
                      style={{
                        fontSize: "0.8rem",
                        color: "#1b5e20",
                        fontWeight: 500,
                      }}
                    >
                      {incompleteTasks.length} will be completed (
                      {selectedTasks.length - incompleteTasks.length} already
                      completed)
                    </span>
                  );
                }
                return null;
              })()}
            </div>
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
              <th>TGT</th>
              <th>Ageing</th>
              <th>Given By</th>
              <th>View</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center" }}>
                  No tasks for this status
                </td>
              </tr>
            ) : (
              filteredTasks.map((task, idx) => (
                <tr key={task.id || idx}>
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
                    <b>{(task.title || task.name || "").toUpperCase()}</b>
                  </td>
                  <td>{formatDate(task.due_date)}</td>
                  <td>{calculateAgeingDisplay(task.created_at)}</td>
                  <td>
                    <div>
                      {`${task.GivenByFirstName || ""} ${
                        task.GivenByLastName || ""
                      }`.trim() ||
                        `${task.FirstName || ""} ${
                          task.LastName || ""
                        }`.trim() ||
                        task.givenBy ||
                        ""}
                    </div>
                    <div className="taskboard-email">
                      {task.GivenByEmail ||
                        task.email ||
                        task.givenByEmail ||
                        ""}
                    </div>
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
                      style={{
                        background: "#fff",
                        border: "1px solid #e0e0e0",
                        borderRadius: "6px",
                        padding: "6px 10px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      onMouseOver={(e) => {
                        e.target.style.background = "#f5f5f5";
                      }}
                      onMouseOut={(e) => {
                        e.target.style.background = "#fff";
                      }}
                      onClick={() => handleActionClick(task)}
                    >
                      <img
                        src={require("../assets/action.png")}
                        alt="Action"
                        style={{ width: 16, height: 16 }}
                      />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TaskBoard;
