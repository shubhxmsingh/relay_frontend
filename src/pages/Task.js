import React, { useState, useEffect } from "react";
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

const statusSummary = [
  { label: "All", color: "#7b6ef6" },
  { label: "Pending", color: "#a259e6" },
  { label: "Planned", color: "#4fc3f7" },
  { label: "WIP", color: "#ff9800" },
  { label: "Completed", color: "#4caf50" },
  { label: "Overaging", color: "#f48fb1" },
  { label: "Delegated", color: "#ffb300" },
  { label: "Reopen", color: "#90a4ae" },
];

function calculateAgeing(createdAt, targetDate) {
  if (!createdAt || !targetDate) return "";
  const created = new Date(createdAt);
  const target = new Date(targetDate);
  const diffTime = target - created;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function calculateAgeingFromNow(createdAt, status) {
  if (!createdAt || status === "Completed") return "";
  const created = new Date(createdAt);
  const now = new Date();
  const diffTime = now - created;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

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

const Task = () => {
  const [showAddTask, setShowAddTask] = useState(false);
  const [showTransferTask, setShowTransferTask] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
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
  const [allEmployees, setAllEmployees] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);

  useEffect(() => {
    fetch(`${process.env.REACT_APP_BASE_URL}api/auth/me`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user)
          setUserId(data.user.userId || data.user.id || data.user.sub);
      });

    // Fetch employees for edit modal
    fetch(`${process.env.REACT_APP_BASE_URL}api/auth/employees`)
      .then((res) => res.json())
      .then((data) => {
        setEmployees(data);
        setAllEmployees(data);
        setFilteredEmployees(data);
      })
      .catch((err) => {
        console.error("Error fetching employees:", err);
        setEmployees([]);
        setAllEmployees([]);
        setFilteredEmployees([]);
      });

    // Fetch departments
    fetch(`${process.env.REACT_APP_BASE_URL}api/auth/departments`)
      .then((res) => res.json())
      .then((data) => {
        setDepartments(data);
      })
      .catch((err) => {
        console.error("Error fetching departments:", err);
        setDepartments([]);
      });
  }, [userId, showSuccess]);

  useEffect(() => {
    if (!userId) return;
    fetch(`${process.env.REACT_APP_BASE_URL}api/task/user/${userId}`, { credentials: 'include' })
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
        setFilteredTasks(tasksArr);
      })
      .catch(() => setTasks([]));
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

  // Filter tasks based on selected department and employee
  useEffect(() => {
    let filtered = [...tasks];

    if (selectedDepartment) {
      filtered = filtered.filter((task) => {
        const taskEmployee = allEmployees.find(
          (emp) => emp.id === task.assigned_to
        );
        return (
          taskEmployee &&
          taskEmployee.department_id === parseInt(selectedDepartment)
        );
      });
    }

    if (selectedEmployee) {
      filtered = filtered.filter(
        (task) => task.assigned_to === parseInt(selectedEmployee)
      );
    }

    setFilteredTasks(filtered);
  }, [tasks, selectedDepartment, selectedEmployee, allEmployees]);

  const handleSearch = () => {
    // The filtering is already handled by useEffect above
    // This function can be used for additional search logic if needed
  };

  const handleReset = () => {
    setSelectedDepartment("");
    setSelectedEmployee("");
    setFilteredEmployees(allEmployees);
    setFilteredTasks(tasks);
  };

  // Handle action button click
  const handleActionClick = (task) => {
    setActionTask(task);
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
    fetch(`${process.env.REACT_APP_BASE_URL}api/task/user/${userId}`, { credentials: 'include' })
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
      .catch((err) => {
        console.error("Error refreshing tasks:", err);
      });
  };

  const handleBulkUploadSuccess = () => {
    setSuccessMessage("Bulk upload completed successfully!");
    setShowSuccess(true);
    // Refresh tasks list
    if (userId) {
      fetch(`${process.env.REACT_APP_BASE_URL}api/task/user/${userId}`, { credentials: 'include' })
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
          setFilteredTasks(tasksArr);
        })
        .catch(() => setTasks([]));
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
          setSuccessMessage("Task created successfully!");
          setShowSuccess(true);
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
              <button className="action-edit-btn" onClick={handleEditTask}>
                ✏️ Edit Task
              </button>
              <button className="action-delete-btn" onClick={handleDeleteTask}>
                🗑️ Delete Task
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
            <button className="task-export-btn">Export Data</button>
            <button
              className="task-bulk-btn"
              onClick={() => setShowBulkUpload(true)}
            >
              Bulk Upload
            </button>
            <button
              className="task-transfer-btn"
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
        {/* Status cards are now immediately above the table */}
        {/* Status cards row styled and animated like TaskBoard/MyTask */}
        <div className="status-cards-row">
          {statusSummary.map((card) => (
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
                  ? tasks.filter((t) => t.status === card.label).length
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
                <th>Target End Date</th>
                <th>Task Type</th>
                <th>Ageing</th>
                <th>Status</th>
                <th>Given To</th>
                <th>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center" }}>
                    No data available in table
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task, idx) => (
                  <tr key={task.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <b>{(task.title || "").toUpperCase()}</b>
                    </td>
                    <td>{formatDate(task.target_date)}</td>
                    <td>{task.TaskType}</td>
                    <td>
                      {calculateAgeingDisplay(task.created_at, task.status)}
                    </td>
                    <td>
                      <span className={`taskboard-status-badge ${task.status}`}>
                        {task.status}
                      </span>
                    </td>
                    <td>
                      <div>
                        {task.FirstName} {task.LastName}
                      </div>
                      <div className="taskboard-email">{task.email}</div>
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Task;
