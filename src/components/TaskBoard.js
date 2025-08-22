import React, { useState, useEffect } from "react";
import { FaEye } from "react-icons/fa";
import "./TaskBoard.css";
import TaskDetailsModal from "./TaskDetailsModal";
import EditTaskModal from "./EditTaskModal";
import SuccessPopup from "./SuccessPopup";
import Select from "react-select";

const statusCards = [
  { label: "All", color: "#7b6ef6" },
  { label: "Pending", color: "#a259e6" },
  { label: "Planned", color: "#4fc3f7" },
  { label: "WIP", color: "#ff9800" },
  { label: "Completed", color: "#4caf50" },
  { label: "Overaging", color: "#f48fb1" },
  { label: "Delegated", color: "#ffb300" },
  { label: "Reopen", color: "#90a4ae" },
];

function calculateAgeingDisplay(createdAt, status) {
  if (!createdAt) return "";
  if (status === "Completed") return "Not aged";

  const created = new Date(createdAt);
  const now = new Date();

  // Zero out the time for both dates to compare only the date part
  const createdDateOnly = new Date(
    created.getFullYear(),
    created.getMonth(),
    created.getDate()
  );
  const nowDateOnly = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const diffDays = Math.floor(
    (nowDateOnly - createdDateOnly) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) {
    // Show hours, always positive and at least 0
    const diffHrs = Math.max(0, Math.floor((now - created) / (1000 * 60 * 60)));
    return `${diffHrs} hr${diffHrs !== 1 ? "s" : ""}`;
  }
  return `${Math.max(0, diffDays)} day${diffDays !== 1 ? "s" : ""}`;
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
  const [showDetails, setShowDetails] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionTask, setActionTask] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [userId, setUserId] = useState(null);
  const [selectedStatusOption, setSelectedStatusOption] = useState(null);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateError, setUpdateError] = useState("");

  useEffect(() => {
    fetch(`${process.env.REACT_APP_BASE_URL}api/auth/me`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user)
          setUserId(data.user.userId || data.user.id || data.user.sub);
      });

    if (!userId) return;
    fetch(`${process.env.REACT_APP_BASE_URL}api/task/myTask/${userId}`, { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        let tasksArr = [];
        if (Array.isArray(data)) {
          tasksArr = data;
        } else if (data && Array.isArray(data.tasks)) {
          tasksArr = data.tasks;
        }
        // Sort by target_date descending (newest first)
        tasksArr.sort((a, b) => new Date(b.target_date) - new Date(a.target_date));
        setTasks(tasksArr);
      })
      .catch(() => setTasks([]));

    // Fetch employees for edit modal
    fetch(`${process.env.REACT_APP_BASE_URL}api/auth/employees`)
      .then((res) => res.json())
      .then((data) => {
        setEmployees(data);
      })
      .catch((err) => {
        console.error("Error fetching employees:", err);
        setEmployees([]);
      });
  }, [userId]);

  const filteredTasks = selectedStatus === 'All'
    ? (Array.isArray(tasks) ? tasks : [])
    : (Array.isArray(tasks) ? tasks.filter(task => (task.status || '').toLowerCase() === selectedStatus.toLowerCase()) : []);

  // Handle action button click
  const handleActionClick = (task) => {
    setActionTask(task);
    setSelectedStatusOption({ value: task.status, label: task.status });
    setUpdateLoading(false);
    setUpdateError("");
    setShowActionModal(true);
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
    setSuccessMessage("Task deleted successfully!");
    setShowSuccess(true);
    fetch(`${process.env.REACT_APP_BASE_URL}api/task/${actionTask.id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currentUserId: userId,
      }),
      credentials: 'include',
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
    setSuccessMessage("Task updated successfully!");
    setShowSuccess(true);
    // Refresh tasks list
    fetch(`${process.env.REACT_APP_BASE_URL}api/task/myTask/${userId}`)
      .then((res) => res.json())
      .then((data) => {
        let tasksArr = [];
        if (Array.isArray(data)) {
          tasksArr = data;
        } else if (data && Array.isArray(data.tasks)) {
          tasksArr = data.tasks;
        }
        // Sort by TGT descending (newest first)
        tasksArr.sort((a, b) => new Date(b.TGT) - new Date(a.TGT));
        setTasks(tasksArr);
      })
      .catch((err) => {
        console.error("Error refreshing tasks:", err);
      });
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
                onClick={() => setShowActionModal(false)}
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
                    setSuccessMessage("Task status updated successfully!");
                    setShowSuccess(true);
                    try {
                      const res = await fetch(`${process.env.REACT_APP_BASE_URL}api/task/${actionTask.id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          ...actionTask,
                          status: newStatus,
                          currentUserId: userId
                        }),
                        credentials: 'include'
                      });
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
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="taskboard-header">
        <h2>My Task</h2>
        <div className="taskboard-header-actions">
          <button className="taskboard-btn">Bulk Complete</button>
          <button className="taskboard-btn">Export Data</button>
          <input
            className="taskboard-search"
            type="text"
            placeholder="Search..."
          />
          <button
            style={{
              background: "#000",
              border: "none",
              borderRadius: "8px",
              padding: "6px 12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              marginLeft: 6,
            }}
          >
            <img
              src={require("../assets/magnifier.png")}
              alt="Search"
              style={{ width: 18, height: 18, filter: "invert(1)" }}
            />
          </button>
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
                ? { ["--status-glow"]: card.color }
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

      <div className="taskboard-table-wrapper">
        <table className="taskboard-table">
          <thead>
            <tr>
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
                <td colSpan="7" style={{ textAlign: "center" }}>
                  No tasks for this status
                </td>
              </tr>
            ) : (
              filteredTasks.map((task, idx) => (
                <tr key={task.id || idx}>
                  <td>{idx + 1}</td>
                  <td>
                    <b>{(task.title || task.name || "").toUpperCase()}</b>
                  </td>
                  <td>{formatDate(task.target_date)}</td>
                  <td>
                    {calculateAgeingDisplay(task.created_at, task.status)}
                  </td>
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
