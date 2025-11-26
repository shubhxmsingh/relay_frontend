import React, { useState, useEffect, useMemo, useCallback } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import getApiUrl from "../utils/api";
import "./YourTeam.css";
import "../components/ResponsiveModal.css";

const columns = [
  "Employee Name",
  "Task Name",
  "Ageing",
  "Assigned By",
  "Status",
  "View Details",
  "Edit",
  "Delete",
];

const normalizeToDate = (value) => {
  if (value instanceof Date) return value;
  const raw = String(value || "").trim();
  if (!raw) return null;
  const isoReady = raw.includes("T") ? raw : raw.replace(" ", "T");
  const date = new Date(isoReady);
  return isNaN(date.getTime()) ? null : date;
};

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

const calculateAgeingDisplay = (targetDateValue) => {
  const anchor = normalizeToDate(targetDateValue);
  if (!anchor) return "";
  const diff = Date.now() - anchor.getTime();
  if (diff <= 0) return "0d";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    const remM = mins % 60;
    return remM > 0 ? `${hrs}h ${remM}m` : `${hrs}h`;
  }
  const days = Math.floor(hrs / 24);
  if (days < 30) {
    const remH = hrs % 24;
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
};

const YourTeam = () => {
  const [search, setSearch] = useState("");
  const [tasks, setTasks] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [modalState, setModalState] = useState({ type: null, task: null });
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [taskDetail, setTaskDetail] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    status: "",
    priority: "",
    due_date: "",
    statusRemark: "",
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      const res = await fetch(getApiUrl("api/task/subordinates"), {
        credentials: "include",
      });
      const data = await res.json();
      const list = Array.isArray(data)
        ? data
        : data && Array.isArray(data.tasks)
        ? data.tasks
        : [];
      setTasks(list);
      setFilteredData(list);
    } catch (err) {
      console.error("Failed to load subordinate tasks", err);
      setTasks([]);
      setFilteredData([]);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const term = search.toLowerCase();
    const next = tasks.filter(
      (t) =>
        `${t.FirstName || ""} ${t.LastName || ""}`
          .toLowerCase()
          .includes(term) ||
        (t.title || "").toLowerCase().includes(term) ||
        (t.status || "").toLowerCase().includes(term)
    );
    setFilteredData(next);
  }, [search, tasks]);

  const statusOptions = useMemo(() => {
    const base = new Set(["Pending", "In Progress", "Completed", "On Hold"]);
    tasks.forEach((task) => {
      if (task.status) {
        base.add(task.status);
      }
    });
    return Array.from(base).filter(Boolean);
  }, [tasks]);

  const priorityOptions = useMemo(() => {
    const base = new Set(["Low", "Medium", "High", "Critical"]);
    tasks.forEach((task) => {
      if (task.priority) {
        base.add(task.priority);
      }
    });
    return Array.from(base).filter(Boolean);
  }, [tasks]);

  useEffect(() => {
    if (!modalState.type || !modalState.task) {
      return;
    }

    if (modalState.type === "delete") {
      setTaskDetail(modalState.task);
      setDetailError("");
      setDetailLoading(false);
      return;
    }

    let ignore = false;
    const fetchDetail = async () => {
      setDetailLoading(true);
      setDetailError("");
      try {
        const res = await fetch(getApiUrl(`api/task/${modalState.task.id}`), {
          credentials: "include",
        });
        if (!res.ok) {
          throw new Error(`Failed to load task (status ${res.status})`);
        }
        const data = await res.json();
        if (!ignore) {
          setTaskDetail(data);
        }
      } catch (err) {
        console.error("Failed to fetch task detail", err);
        if (!ignore) {
          setDetailError(
            err?.message || "Unable to fetch task details right now."
          );
          setTaskDetail(null);
        }
      } finally {
        if (!ignore) {
          setDetailLoading(false);
        }
      }
    };

    fetchDetail();

    return () => {
      ignore = true;
    };
  }, [modalState]);

  useEffect(() => {
    if (modalState.type !== "edit" || !taskDetail) {
      return;
    }

    const toDateInput = (value) => {
      if (!value) return "";
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return "";
      return date.toISOString().slice(0, 10);
    };

    const nextStatus = taskDetail.status || statusOptions[0] || "";
    const nextPriority = taskDetail.priority || priorityOptions[0] || "";

    setEditForm({
      title: taskDetail.title || "",
      description: taskDetail.description || "",
      status: nextStatus,
      priority: nextPriority,
      due_date: toDateInput(taskDetail.due_date),
      statusRemark: "",
    });
  }, [modalState.type, taskDetail, statusOptions, priorityOptions]);

  const closeModal = () => {
    setModalState({ type: null, task: null });
    setTaskDetail(null);
    setDetailError("");
    setDetailLoading(false);
    setEditForm({
      title: "",
      description: "",
      status: "",
      priority: "",
      due_date: "",
      statusRemark: "",
    });
    setEditSubmitting(false);
    setDeleteSubmitting(false);
  };

  const openModal = (type, task) => {
    setModalState({ type, task });
  };

  const handleEditFieldChange = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
  };

  const formatDisplayDate = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!taskDetail) return;
    setEditSubmitting(true);
    setDetailError("");
    try {
      const payload = {
        title: editForm.title?.trim() || "",
        description: editForm.description || "",
        status: editForm.status || taskDetail.status || "",
        priority: editForm.priority || taskDetail.priority || "",
        due_date: editForm.due_date || null,
        statusRemark: editForm.statusRemark || undefined,
        assigned_to: taskDetail.assigned_to,
        department_id: taskDetail.department_id,
        kpi: taskDetail.kpi,
        project_id: taskDetail.project_id,
      };

      const res = await fetch(getApiUrl(`api/task/${taskDetail.id}`), {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.message || "Failed to update task");
      }

      await loadTasks();
      closeModal();
    } catch (err) {
      console.error("Failed to update task", err);
      setDetailError(err.message || "Unable to update task right now.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!taskDetail) return;
    setDeleteSubmitting(true);
    setDetailError("");
    try {
      const res = await fetch(getApiUrl(`api/task/${taskDetail.id}`), {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || data.message || "Failed to delete task");
      }
      await loadTasks();
      closeModal();
    } catch (err) {
      console.error("Failed to delete task", err);
      setDetailError(err.message || "Unable to delete task right now.");
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="summarize-page">
        <header className="summarize-header">
          <div>
            <h1>Your Team</h1>
            <p>
              Monitor delegated work, track updates, and act quickly with an
              at-a-glance summary.
            </p>
          </div>
          <div className="summarize-search">
            <label htmlFor="summarize-search" className="sr-only">
              Search team tasks
            </label>
            <div className="summarize-search-field">
              <input
                id="summarize-search"
                type="text"
                value={search}
                placeholder="Search by teammate, task, or status"
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className="summarize-search-icon" aria-hidden>
                ⌕
              </span>
            </div>
          </div>
        </header>

        <section className="summarize-card">
          <div className="summarize-table-wrapper">
            <table className="summarize-table">
              <thead>
                <tr>
                  {columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="summarize-empty">
                      No records match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((t, idx) => (
                    <tr key={t.id || idx}>
                      <td
                        className="summarize-employee"
                        style={{ "--indent-level": t.hierarchyLevel || 0 }}
                      >
                        <span className="summarize-employee-name">
                          {`${t.FirstName || ""} ${t.LastName || ""}`.trim() ||
                            "—"}
                        </span>
                        {t.roleTitle && (
                          <span className="summarize-badge">{t.roleTitle}</span>
                        )}
                      </td>
                      <td>{t.title || "—"}</td>
                      <td>
                        {calculateAgeingDisplay(resolveTaskTargetDate(t)) ||
                          "—"}
                      </td>
                      <td>
                        {`${t.GivenByFirstName || ""} ${
                          t.GivenByLastName || ""
                        }`.trim() || "—"}
                      </td>
                      <td>
                        <span
                          className={`summarize-status summarize-status--${(
                            t.status || "pending"
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {t.status || "Pending"}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="summarize-btn summarize-btn--ghost"
                          onClick={() => openModal("view", t)}
                        >
                          View
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="summarize-btn summarize-btn--primary"
                          disabled={!t.canEdit}
                          onClick={() => {
                            if (t.canEdit) openModal("edit", t);
                          }}
                          title={
                            !t.canEdit ? "Edit permission denied" : "Edit task"
                          }
                        >
                          Edit
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="summarize-btn summarize-btn--danger"
                          disabled={!t.canDelete}
                          onClick={() => {
                            if (t.canDelete) openModal("delete", t);
                          }}
                          title={
                            !t.canDelete
                              ? "Delete permission denied"
                              : "Delete task"
                          }
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <footer className="summarize-footer" aria-live="polite">
            Showing {filteredData.length} entr
            {filteredData.length === 1 ? "y" : "ies"}
          </footer>
        </section>
        {modalState.type && (
          <div className="modal-overlay-responsive summarize-modal-overlay">
            <div
              className={`modal-content-responsive summarize-modal summarize-modal--${modalState.type}`}
              role="dialog"
              aria-modal="true"
            >
              <button
                type="button"
                className="modal-close-responsive"
                onClick={closeModal}
                aria-label="Close"
              >
                ×
              </button>

              {modalState.type === "view" && (
                <>
                  <header className="summarize-modal-header">
                    <span className="summarize-modal-eyebrow">Task detail</span>
                    <h2>
                      {taskDetail?.title || modalState.task?.title || "Task"}
                    </h2>
                    {taskDetail?.status && (
                      <span
                        className={`summarize-status summarize-status--${taskDetail.status
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {taskDetail.status}
                      </span>
                    )}
                  </header>
                  <div className="summarize-modal-body">
                    {detailLoading ? (
                      <div className="summarize-modal-loading">
                        Fetching the latest updates…
                      </div>
                    ) : detailError ? (
                      <div className="summarize-modal-error">{detailError}</div>
                    ) : taskDetail ? (
                      <>
                        <div className="summarize-modal-grid">
                          <div>
                            <span className="summarize-modal-label">
                              Assigned to
                            </span>
                            <p className="summarize-modal-primary">
                              {taskDetail.assignee_name ||
                                `${taskDetail.FirstName || ""} ${
                                  taskDetail.LastName || ""
                                }`.trim() ||
                                "—"}
                            </p>
                            {(taskDetail.assignee_email ||
                              taskDetail.assigneeEmail ||
                              taskDetail.assignee?.email) && (
                              <p className="summarize-modal-subtext">
                                {taskDetail.assignee_email ||
                                  taskDetail.assigneeEmail ||
                                  taskDetail.assignee?.email}
                              </p>
                            )}
                          </div>
                          <div>
                            <span className="summarize-modal-label">
                              Assigned by
                            </span>
                            <p className="summarize-modal-primary">
                              {taskDetail.given_by_name ||
                                `${taskDetail.GivenByFirstName || ""} ${
                                  taskDetail.GivenByLastName || ""
                                }`.trim() ||
                                "—"}
                            </p>
                            {(taskDetail.given_by_email ||
                              taskDetail.givenByEmail ||
                              taskDetail.givenBy?.email) && (
                              <p className="summarize-modal-subtext">
                                {taskDetail.given_by_email ||
                                  taskDetail.givenByEmail ||
                                  taskDetail.givenBy?.email}
                              </p>
                            )}
                          </div>
                          <div>
                            <span className="summarize-modal-label">
                              Priority
                            </span>
                            <p>{taskDetail.priority || "—"}</p>
                          </div>
                          <div>
                            <span className="summarize-modal-label">
                              Due date
                            </span>
                            <p>{formatDisplayDate(taskDetail.due_date)}</p>
                          </div>
                          <div>
                            <span className="summarize-modal-label">
                              Created on
                            </span>
                            <p>{formatDisplayDate(taskDetail.created_at)}</p>
                          </div>
                          <div>
                            <span className="summarize-modal-label">
                              Last updated
                            </span>
                            <p>{formatDisplayDate(taskDetail.updated_at)}</p>
                          </div>
                        </div>
                        <div className="summarize-modal-section">
                          <h3>Description</h3>
                          <p className="summarize-modal-text">
                            {taskDetail.description ||
                              "No description provided."}
                          </p>
                        </div>
                        <div className="summarize-modal-section">
                          <h3>Latest activity</h3>
                          {taskDetail.actions &&
                          taskDetail.actions.length > 0 ? (
                            <ol className="summarize-modal-timeline">
                              {taskDetail.actions
                                .slice()
                                .sort(
                                  (a, b) =>
                                    new Date(b.createdAt).getTime() -
                                    new Date(a.createdAt).getTime()
                                )
                                .map((action) => (
                                  <li key={action.id}>
                                    <div className="summarize-modal-timeline-entry">
                                      <div>
                                        <span className="summarize-modal-chip">
                                          {action.status || "Update"}
                                        </span>
                                        <p>{action.remark || "No remark"}</p>
                                      </div>
                                      <div className="summarize-modal-meta">
                                        <span>{action.createdBy || "—"}</span>
                                        <span>
                                          {formatDisplayDate(action.createdAt)}
                                        </span>
                                      </div>
                                    </div>
                                  </li>
                                ))}
                            </ol>
                          ) : (
                            <p className="summarize-modal-empty">
                              No activity recorded yet.
                            </p>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="summarize-modal-empty">
                        Task details are unavailable.
                      </div>
                    )}
                  </div>
                  <footer className="summarize-modal-footer">
                    <button
                      type="button"
                      className="summarize-btn summarize-btn--ghost"
                      onClick={closeModal}
                    >
                      Close
                    </button>
                    {modalState.task?.canEdit && (
                      <button
                        type="button"
                        className="summarize-btn summarize-btn--primary"
                        onClick={() => openModal("edit", modalState.task)}
                      >
                        Edit task
                      </button>
                    )}
                    {modalState.task?.canDelete && (
                      <button
                        type="button"
                        className="summarize-btn summarize-btn--danger"
                        onClick={() => openModal("delete", modalState.task)}
                      >
                        Delete
                      </button>
                    )}
                  </footer>
                </>
              )}

              {modalState.type === "edit" && (
                <form
                  className="summarize-modal-body"
                  onSubmit={handleEditSubmit}
                >
                  <header className="summarize-modal-header">
                    <span className="summarize-modal-eyebrow">Edit task</span>
                    <h2>
                      {taskDetail?.title ||
                        modalState.task?.title ||
                        "Update task"}
                    </h2>
                    <p className="summarize-modal-text">
                      Update fields, tweak status, or add a status remark for
                      the assignee.
                    </p>
                  </header>

                  {(detailLoading || !taskDetail) && !detailError ? (
                    <div className="summarize-modal-loading">
                      Preparing the latest data…
                    </div>
                  ) : (
                    <>
                      {detailError && (
                        <div className="summarize-modal-error">
                          {detailError}
                        </div>
                      )}
                      <div className="summarize-form-grid">
                        <label className="summarize-form-field">
                          <span>Task title</span>
                          <input
                            type="text"
                            value={editForm.title}
                            onChange={(e) =>
                              handleEditFieldChange("title", e.target.value)
                            }
                            maxLength={200}
                            required
                          />
                        </label>
                        <label className="summarize-form-field">
                          <span>Status</span>
                          <select
                            value={editForm.status}
                            onChange={(e) =>
                              handleEditFieldChange("status", e.target.value)
                            }
                            required
                          >
                            <option value="" disabled>
                              Select status
                            </option>
                            {statusOptions.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="summarize-form-field">
                          <span>Priority</span>
                          <select
                            value={editForm.priority}
                            onChange={(e) =>
                              handleEditFieldChange("priority", e.target.value)
                            }
                            required
                          >
                            <option value="" disabled>
                              Select priority
                            </option>
                            {priorityOptions.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="summarize-form-field">
                          <span>Due date</span>
                          <input
                            type="date"
                            value={editForm.due_date}
                            onChange={(e) =>
                              handleEditFieldChange("due_date", e.target.value)
                            }
                          />
                        </label>
                      </div>
                      <label className="summarize-form-field">
                        <span>Description</span>
                        <textarea
                          value={editForm.description}
                          onChange={(e) =>
                            handleEditFieldChange("description", e.target.value)
                          }
                          rows={4}
                          maxLength={4000}
                          placeholder="Describe the task, goals, or blockers"
                        />
                      </label>
                      <label className="summarize-form-field">
                        <span>Status remark</span>
                        <textarea
                          value={editForm.statusRemark}
                          onChange={(e) =>
                            handleEditFieldChange(
                              "statusRemark",
                              e.target.value
                            )
                          }
                          rows={3}
                          maxLength={2000}
                          placeholder="Leave a note to share context with the assignee"
                        />
                      </label>
                    </>
                  )}

                  <footer className="summarize-modal-footer">
                    <button
                      type="button"
                      className="summarize-btn summarize-btn--ghost"
                      onClick={closeModal}
                      disabled={editSubmitting}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="summarize-btn summarize-btn--primary"
                      disabled={editSubmitting || detailLoading || !taskDetail}
                    >
                      {editSubmitting ? "Saving…" : "Save changes"}
                    </button>
                  </footer>
                </form>
              )}

              {modalState.type === "delete" && (
                <div className="summarize-modal-body">
                  <header className="summarize-modal-header">
                    <span className="summarize-modal-eyebrow summarize-modal-eyebrow--danger">
                      Dangerous action
                    </span>
                    <h2>Delete this task?</h2>
                    <p className="summarize-modal-text">
                      This will permanently remove{" "}
                      <strong>
                        {modalState.task?.title || "the selected task"}
                      </strong>
                      . Team members will lose access to its history.
                    </p>
                  </header>
                  {detailError && (
                    <div className="summarize-modal-error">{detailError}</div>
                  )}
                  <footer className="summarize-modal-footer">
                    <button
                      type="button"
                      className="summarize-btn summarize-btn--ghost"
                      onClick={closeModal}
                      disabled={deleteSubmitting}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="summarize-btn summarize-btn--danger"
                      onClick={handleDeleteConfirm}
                      disabled={deleteSubmitting}
                    >
                      {deleteSubmitting ? "Deleting…" : "Delete task"}
                    </button>
                  </footer>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default YourTeam;
