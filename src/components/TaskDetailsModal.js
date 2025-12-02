import React, { useEffect, useMemo, useState } from "react";
import getApiUrl from "../utils/api";

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString();
}

function formatDateTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  const datePart = d.toLocaleDateString();
  const timePart = d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${datePart} • ${timePart}`;
}

function getInitials(name, email) {
  if (name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? "";
    const second = parts[1]?.[0] ?? "";
    const letters = `${first}${second}`.trim();
    if (letters) {
      return letters.toUpperCase();
    }
  }

  if (email) {
    return email.slice(0, 2).toUpperCase();
  }

  return "NA";
}

const TaskDetailsModal = ({ open, onClose, task, showGivenBy = false }) => {
  const [details, setDetails] = useState(task || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedAssigneeTaskId, setSelectedAssigneeTaskId] = useState(
    task?.id ? String(task.id) : null
  );

  const deriveAssigneeId = (assignee) => {
    if (!assignee) return "";
    const candidate =
      assignee.taskId ??
      assignee.userId ??
      assignee.id ??
      assignee.email ??
      assignee.name ??
      "";
    return String(candidate);
  };

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    if (!task) {
      setDetails(null);
      setSelectedAssigneeTaskId(null);
      setError(null);
      setLoading(false);
      return undefined;
    }

    setDetails(task);
    setSelectedAssigneeTaskId(task.id ? String(task.id) : null);
    setError(null);

    if (!task.id) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    setLoading(true);

    fetch(getApiUrl(`api/task/${task.id}`), {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to fetch task details (${res.status})`);
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setDetails(data);

        if (Array.isArray(data.assignees) && data.assignees.length > 0) {
          const preferred =
            data.assignees.find((assignee) => assignee.isCurrent) ||
            data.assignees[0];

          setSelectedAssigneeTaskId(deriveAssigneeId(preferred));
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || cancelled) return;
        console.error("Failed to load task details:", err);
        setError(err.message || "Failed to load task details");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [open, task]);

  const rawTask = details || task;

  const assignees = useMemo(() => {
    if (Array.isArray(details?.assignees) && details.assignees.length > 0) {
      return details.assignees;
    }

    if (!rawTask) {
      return [];
    }

    const firstName =
      rawTask.FirstName || rawTask.first_name || rawTask.assignee_name || "";
    const lastName =
      rawTask.LastName || rawTask.last_name || rawTask.assignee_last || "";
    const displayName = [firstName, lastName].filter(Boolean).join(" ").trim();

    const timeline = [];

    if (rawTask.created_at) {
      timeline.push({
        id: `assigned-${rawTask.id}`,
        status: "Assigned",
        remark: null,
        createdAt: rawTask.created_at,
        createdBy: rawTask.given_by_name || "System",
      });
    }

    if (Array.isArray(rawTask.actions)) {
      rawTask.actions.forEach((action) => {
        timeline.push({
          id: action.id,
          status: action.status || action.action,
          remark: action.remark || action.remarks || null,
          createdAt: action.createdAt || action.created_at,
          createdBy: action.createdBy || "System",
        });
      });
    }

    return [
      {
        taskId: rawTask.id,
        userId: rawTask.assigned_to,
        name: displayName || "Unassigned",
        email: rawTask.email || rawTask.assignee_email || null,
        status: rawTask.status,
        dueDate: rawTask.due_date,
        createdAt: rawTask.created_at,
        groupId: rawTask.group_id || null,
        isCurrent: true,
        timeline,
      },
    ];
  }, [details?.assignees, rawTask]);

  const selectedAssignee = useMemo(() => {
    if (!assignees.length) return null;
    if (!selectedAssigneeTaskId) return assignees[0];

    const match = assignees.find(
      (assignee) => deriveAssigneeId(assignee) === selectedAssigneeTaskId
    );

    return match || assignees[0];
  }, [assignees, selectedAssigneeTaskId]);

  const timelineEvents = selectedAssignee?.timeline || [];
  const delegationChildren = useMemo(() => {
    const source = details?.delegationChildren ?? rawTask?.delegationChildren;
    if (!Array.isArray(source)) {
      return [];
    }
    return source.map((child) => {
      const title =
        typeof child?.title === "string" && child.title.trim()
          ? child.title.trim()
          : "Delegated task";
      const statusRaw =
        typeof child?.status === "string" && child.status.trim()
          ? child.status.trim()
          : "Pending";
      const statusKey = statusRaw.toLowerCase();
      const assigneeFirst = child?.assignee?.first_name || child?.assignee?.FirstName || "";
      const assigneeLast = child?.assignee?.last_name || child?.assignee?.LastName || "";
      const assigneeName = [assigneeFirst, assigneeLast]
        .filter(Boolean)
        .join(" ")
        .trim();
      return {
        id: child?.id ?? child?.task_id ?? title,
        title,
        status: statusRaw,
        statusKey,
        assigneeName: assigneeName || "Unassigned",
        dueDate: child?.due_date || null,
        createdAt: child?.created_at || null,
      };
    });
  }, [details?.delegationChildren, rawTask?.delegationChildren]);

  if (!open || !task) {
    return null;
  }

  const fileAttachment =
    rawTask?.file_attachment ||
    rawTask?.fileAttachment ||
    rawTask?.attachment ||
    null;

  const fileAttachmentUrl = fileAttachment
    ? getApiUrl(`uploads/${encodeURIComponent(fileAttachment)}`)
    : null;

  const givenByNameRaw = `${rawTask?.GivenByFirstName || ""} ${
    rawTask?.GivenByLastName || ""
  }`
    .trim()
    .replace(/\s+/g, " ");
  const givenByName =
    givenByNameRaw || rawTask?.given_by_name || rawTask?.givenBy || "-";
  const givenByEmail =
    rawTask?.GivenByEmail ||
    rawTask?.given_by_email ||
    rawTask?.givenByEmail ||
    "";

  const givenByNode = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontWeight: 600,
          fontSize: "1rem",
          textTransform: "uppercase",
        }}
      >
        {getInitials(givenByName === "-" ? "" : givenByName, givenByEmail)}
      </div>
      <div>
        <div
          style={{
            fontWeight: 600,
            color: "#1f2937",
            fontSize: "1rem",
          }}
        >
          {givenByName}
        </div>
        <div
          style={{
            color: "#6b7280",
            fontSize: "0.9rem",
            marginTop: 2,
          }}
        >
          {givenByEmail || ""}
        </div>
      </div>
    </div>
  );

  const statusBadge = (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "4px 12px",
        borderRadius: "20px",
        fontSize: "0.8rem",
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        background:
          rawTask?.status === "Pending"
            ? "rgba(227, 6, 19, 0.1)"
            : rawTask?.status === "Completed"
            ? "rgba(39, 174, 96, 0.1)"
            : "rgba(255, 152, 0, 0.1)",
        color:
          rawTask?.status === "Pending"
            ? "#e30613"
            : rawTask?.status === "Completed"
            ? "#27ae60"
            : "#ff9800",
        border: "1px solid",
        borderColor:
          rawTask?.status === "Pending"
            ? "rgba(227, 6, 19, 0.2)"
            : rawTask?.status === "Completed"
            ? "rgba(39, 174, 96, 0.2)"
            : "rgba(255, 152, 0, 0.2)",
      }}
    >
      {rawTask?.status || "Unknown"}
    </span>
  );

  const assignedTo = selectedAssignee ? (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          background: "linear-gradient(135deg, #6c757d 0%, #868e96 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontWeight: 600,
          fontSize: "1rem",
          textTransform: "uppercase",
        }}
      >
        {getInitials(selectedAssignee.name, selectedAssignee.email)}
      </div>
      <div>
        <div style={{ fontWeight: 600, color: "#1f2937", fontSize: "1rem" }}>
          {selectedAssignee.name}
        </div>
        <div style={{ color: "#6b7280", fontSize: "0.9rem", marginTop: 2 }}>
          {selectedAssignee.email || "No email"}
        </div>
      </div>
    </div>
  ) : (
    "-"
  );

  const descriptionValue = rawTask?.description
    ? rawTask.description
    : "-";

  const detailRows = [
    { key: "title", label: "Title", value: rawTask?.title || "-" },
    { key: "description", label: "Description", value: descriptionValue },
    { key: "status", label: "Status", value: statusBadge },
    {
      key: "dueDate",
      label: "Target Date",
      value: rawTask?.due_date ? formatDate(rawTask.due_date) : "-",
    },
    { key: "priority", label: "Priority", value: rawTask?.priority || "-" },
    {
      key: "project",
      label: "Project",
      value: rawTask?.project?.name || rawTask?.project_name || "N/A",
    },
    {
      key: "startDate",
      label: "Start Date",
      value: rawTask?.start_date ? formatDate(rawTask.start_date) : "-",
    },
    {
      key: "createdAt",
      label: "Created At",
      value: rawTask?.created_at ? formatDate(rawTask.created_at) : "-",
    },
  ];

  if (showGivenBy) {
    detailRows.push({ key: "givenBy", label: "Given By", value: givenByNode });
  } else {
    detailRows.push({ key: "assignedTo", label: "Assigned To", value: assignedTo });
  }

  if (fileAttachment && fileAttachmentUrl) {
    detailRows.push({
      key: "attachment",
      label: "File Attachment",
      value: (
        <a
          href={fileAttachmentUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
        >
          {fileAttachment}
        </a>
      ),
    });
  }

  const renderAssigneeChip = (assignee) => {
    const key = deriveAssigneeId(assignee);
    const selectedId = deriveAssigneeId(selectedAssignee);
    const isActive = selectedId === key;

    return (
      <button
        key={key}
        type="button"
        className="task-assignee-chip"
        onClick={() => setSelectedAssigneeTaskId(key)}
        style={{
          borderRadius: "16px",
          border: "1px solid",
          borderColor: isActive ? "#7b6ef6" : "#e5e7eb",
          background: isActive ? "rgba(123, 110, 246, 0.12)" : "#fff",
          padding: "10px 16px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          boxShadow: isActive
            ? "0 8px 22px rgba(123, 110, 246, 0.18)"
            : "0 2px 6px rgba(15, 23, 42, 0.04)",
          transition: "all 0.18s ease",
          minWidth: "220px",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: isActive
              ? "linear-gradient(135deg, #7b6ef6 0%, #8674ff 100%)"
              : "linear-gradient(135deg, #6c757d 0%, #868e96 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontWeight: 600,
            fontSize: "0.95rem",
            textTransform: "uppercase",
          }}
        >
          {getInitials(assignee.name, assignee.email)}
        </div>
        <div style={{ textAlign: "left" }}>
          <div
            style={{
              fontWeight: 600,
              color: "#1f2937",
              fontSize: "0.95rem",
              marginBottom: 2,
            }}
          >
            {assignee.name}
          </div>
          <div style={{ color: "#6b7280", fontSize: "0.8rem" }}>
            {assignee.email || "No email"}
          </div>
          <div
            style={{
              marginTop: 6,
              fontSize: "0.78rem",
              fontWeight: 600,
              color: isActive ? "#4f46e5" : "#4b5563",
            }}
          >
            Status: {assignee.status || "Unknown"}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div
      className="modal-overlay"
      style={{
        display: "flex",
        zIndex: 9999,
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.5)",
        backdropFilter: "blur(4px)",
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      }}
    >
      <div
        className="modal-content"
        style={{
          minWidth: 640,
          background: "#fff",
          borderRadius: 24,
          padding: 0,
          marginBottom: 40, // Add extra bottom margin
          boxShadow:
            "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05)",
          maxWidth: 920,
          width: "96%",
          position: "relative",
          animation: "fadeInModal 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
          overflow: "hidden",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <button
          className="modal-close"
          onClick={onClose}
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            fontSize: 20,
            border: "none",
            background: "rgba(255, 255, 255, 0.9)",
            cursor: "pointer",
            color: "#374151",
            transition: "all 0.2s ease",
            borderRadius: "50%",
            width: 36,
            height: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10,
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
            backdropFilter: "blur(10px)",
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.color = "#e30613";
            e.currentTarget.style.background = "rgba(255, 255, 255, 1)";
            e.currentTarget.style.transform = "scale(1.1)";
            e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.2)";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.color = "#374151";
            e.currentTarget.style.background = "rgba(255, 255, 255, 0.9)";
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.15)";
          }}
          aria-label="Close"
        >
          ×
        </button>
        <div
          style={{
            background: "linear-gradient(135deg, #6c757d 0%, #868e96 100%)",
            padding: "32px 32px 24px 32px",
            color: "white",
            textAlign: "center",
            position: "relative",
            flex: "0 0 auto",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontWeight: 700,
              fontSize: "1.5rem",
              letterSpacing: "0.02em",
              fontFamily: "inherit",
              textShadow: "0 2px 4px rgba(0,0,0,0.1)",
            }}
          >
            Task Details
          </h2>
          <div
            style={{
              marginTop: 8,
              opacity: 0.9,
              fontSize: "0.9rem",
              fontWeight: 400,
            }}
          >
            View complete task information
          </div>
        </div>
        <div
          style={{
            padding: "32px",
            background: "#fafbfc",
            flex: "1 1 auto",
            overflowY: "auto",
          }}
        >
          <div className="task-details-grid">
            {detailRows.map((row) => {
              const isNode = React.isValidElement(row.value);
              return (
                <div key={row.key} className="task-detail-item">
                  <div className="task-detail-label">{row.label}</div>
                  <div
                    className={`task-detail-value${
                      isNode ? " has-node" : ""
                    }`}
                  >
                    {row.value}
                  </div>
                </div>
              );
            })}
          </div>

          {assignees.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 12,
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: "1.05rem",
                    color: "#1f2937",
                    fontWeight: 700,
                  }}
                >
                  Assignees
                </h3>
                {assignees.length > 1 && (
                  <span style={{ color: "#6b7280", fontSize: "0.8rem" }}>
                    Select an assignee to view timeline
                  </span>
                )}
              </div>
              <div className="task-details-assignee-grid">
                {assignees.map((assignee) => renderAssigneeChip(assignee))}
              </div>
            </div>
          )}

            {delegationChildren.length > 0 && (
              <div style={{ marginTop: 32 }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: "1.05rem",
                    color: "#1f2937",
                    fontWeight: 700,
                  }}
                >
                  Delegated Tasks
                </h3>
                <div className="delegation-children-grid">
                  {delegationChildren.map((child) => (
                    <div key={child.id} className="delegation-children-card">
                      <div className="delegation-children-header">
                        <div className="delegation-children-title">{child.title}</div>
                        <span className={`delegation-children-badge status-${child.statusKey}`}>
                          {child.status}
                        </span>
                      </div>
                      <div className="delegation-children-meta">
                        <div>
                          <span className="delegation-children-label">Owner:</span>
                          <span>{child.assigneeName}</span>
                        </div>
                        <div>
                          <span className="delegation-children-label">Due:</span>
                          <span>{child.dueDate ? formatDate(child.dueDate) : "-"}</span>
                        </div>
                      </div>
                      {child.createdAt && (
                        <div className="delegation-children-created">
                          Created {formatDate(child.createdAt)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          <div style={{ marginTop: 32 }}>
            <h3
              style={{
                margin: 0,
                fontSize: "1.05rem",
                color: "#1f2937",
                fontWeight: 700,
              }}
            >
              Activity Timeline
            </h3>
            {loading && (
              <div className="task-details-loading">Loading timeline…</div>
            )}
            {error && <div className="task-details-error">{error}</div>}
            {!loading && !error && timelineEvents.length === 0 && (
              <div className="task-details-empty">No activity recorded yet.</div>
            )}
            {timelineEvents.length > 0 && (
              <ul className="task-timeline">
                {timelineEvents.map((event) => (
                  <li
                    key={event.id || event.createdAt}
                    className="task-timeline-item"
                  >
                    <span className="task-timeline-marker" />
                    <div>
                      <div className="task-timeline-status">
                        {event.status || "Status Update"}
                      </div>
                      {event.remark && (
                        <div className="task-timeline-remark">{event.remark}</div>
                      )}
                      <div className="task-timeline-meta">
                        {formatDateTime(event.createdAt)}
                        {event.createdBy ? ` • ${event.createdBy}` : ""}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <style>{`
        .task-details-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 18px 24px;
          margin-bottom: 32px;
        }

        .task-detail-item {
          background: #fff;
          border-radius: 16px;
          border: 1px solid rgba(15, 23, 42, 0.08);
          padding: 18px 20px;
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.06);
        }

        .task-detail-label {
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: #6b7280;
          text-transform: uppercase;
          margin-bottom: 10px;
        }

        .task-detail-value {
          color: #1f2937;
          font-weight: 500;
          line-height: 1.55;
          font-size: 0.95rem;
          white-space: pre-wrap;
        }

        .task-detail-value.has-node {
          font-weight: 400;
          font-size: 1rem;
          color: inherit;
          white-space: normal;
        }

        .task-detail-item a {
          color: #4f46e5;
          font-weight: 600;
          text-decoration: none;
        }

        .task-detail-item a:hover {
          text-decoration: underline;
        }

        .task-details-assignee-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 12px;
        }

        .delegation-children-grid {
          margin-top: 16px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 16px;
        }

        .delegation-children-card {
          background: #fff;
          border-radius: 16px;
          border: 1px solid rgba(15, 23, 42, 0.08);
          padding: 18px 20px;
          box-shadow: 0 8px 22px rgba(15, 23, 42, 0.05);
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .delegation-children-header {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: flex-start;
        }

        .delegation-children-title {
          font-weight: 600;
          color: #1f2937;
          font-size: 0.96rem;
          line-height: 1.35;
        }

        .delegation-children-badge {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          padding: 4px 10px;
          border-radius: 999px;
          background: rgba(99, 102, 241, 0.1);
          color: #4f46e5;
          border: 1px solid rgba(99, 102, 241, 0.25);
          white-space: nowrap;
        }

        .delegation-children-badge.status-completed {
          background: rgba(39, 174, 96, 0.12);
          color: #1b9c5a;
          border-color: rgba(39, 174, 96, 0.28);
        }

        .delegation-children-badge.status-pending {
          background: rgba(227, 6, 19, 0.1);
          color: #c81e1e;
          border-color: rgba(227, 6, 19, 0.26);
        }

        .delegation-children-badge.status-wip {
          background: rgba(255, 152, 0, 0.15);
          color: #b45309;
          border-color: rgba(255, 152, 0, 0.25);
        }

        .delegation-children-meta {
          display: flex;
          flex-direction: column;
          gap: 6px;
          color: #4b5563;
          font-size: 0.88rem;
        }

        .delegation-children-label {
          font-weight: 600;
          margin-right: 6px;
          color: #1f2937;
        }

        .delegation-children-created {
          font-size: 0.78rem;
          color: #9ca3af;
          margin-top: 6px;
        }

        .task-assignee-chip {
          border: none;
          background: transparent;
          padding: 0;
          text-align: left;
          cursor: pointer;
        }

        .task-assignee-chip:focus {
          outline: none;
        }

        .task-timeline {
          list-style: none;
          padding-left: 20px;
          margin: 20px 0 0;
          position: relative;
        }

        .task-timeline::before {
          content: "";
          position: absolute;
          top: 6px;
          bottom: 0;
          left: 6px;
          width: 2px;
          background: rgba(123, 110, 246, 0.18);
        }

        .task-timeline-item {
          position: relative;
          padding-left: 28px;
          margin-bottom: 18px;
        }

        .task-timeline-item:last-child {
          margin-bottom: 0;
        }

        .task-timeline-marker {
          position: absolute;
          left: 0;
          top: 4px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #7b6ef6;
          box-shadow: 0 0 0 4px rgba(123, 110, 246, 0.18);
        }

        .task-timeline-status {
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 4px;
        }

        .task-timeline-remark {
          color: #4b5563;
          margin-bottom: 4px;
          white-space: pre-wrap;
        }

        .task-timeline-meta {
          color: #6b7280;
          font-size: 0.82rem;
        }

        .task-details-loading {
          color: #6b7280;
          font-size: 0.85rem;
          margin-top: 12px;
        }

        .task-details-error {
          color: #dc2626;
          font-size: 0.9rem;
          margin-top: 12px;
          font-weight: 600;
        }

        .task-details-empty {
          color: #6b7280;
          font-size: 0.85rem;
          margin-top: 12px;
        }
      `}</style>
    </div>
  );
};

export default TaskDetailsModal;
