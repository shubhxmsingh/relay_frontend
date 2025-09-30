import React from "react";
import getApiUrl from "../utils/api";

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString();
}

const labelStyle = {
  fontWeight: 600,
  padding: "16px 0 12px 16px",
  color: "#6b7280",
  fontSize: "0.8rem",
  textAlign: "left",
  verticalAlign: "top",
  width: "35%",
  letterSpacing: "0.02em",
  textTransform: "uppercase",
};

const valueStyle = {
  padding: "16px 0 12px 20px",
  color: "#1f2937",
  fontSize: "1rem",
  textAlign: "left",
  wordBreak: "break-word",
  width: "65%",
  fontWeight: 500,
  lineHeight: "1.5",
};

const TaskDetailsModal = ({ open, onClose, task, showGivenBy = false }) => {
  if (!open || !task) return null;

  const fileAttachment =
    task.file_attachment || task.fileAttachment || task.attachment || null;
  const fileAttachmentUrl = fileAttachment
    ? getApiUrl(`uploads/${encodeURIComponent(fileAttachment)}`)
    : null;

  const assignedTo = task.FirstName ? (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
      }}
    >
      <div
        style={{
          width: "40px",
          height: "40px",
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
        {(task.FirstName?.[0] || "") + (task.LastName?.[0] || "")}
      </div>
      <div>
        <div style={{ fontWeight: 600, color: "#1f2937", fontSize: "1rem" }}>
          {task.FirstName} {task.LastName || ""}
        </div>
        <div style={{ color: "#6b7280", fontSize: "0.9rem", marginTop: 2 }}>
          {task.email || ""}
        </div>
      </div>
    </div>
  ) : (
    "-"
  );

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
          minWidth: 480,
          background: "#fff",
          borderRadius: 24,
          padding: "0",
          marginBottom: 40, // Add extra bottom margin
          boxShadow:
            "0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05)",
          maxWidth: 600,
          width: "95%",
          position: "relative",
          animation: "fadeInModal 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
          overflow: "hidden",
          maxHeight: "85vh",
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
          <table
            style={{
              width: "100%",
              borderCollapse: "separate",
              borderSpacing: "0",
              margin: "0 auto",
              background: "white",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow:
                "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)",
            }}
          >
            <tbody>
              <tr>
                <td style={labelStyle}>Title</td>
                <td style={valueStyle}>{task.title}</td>
              </tr>
              <tr>
                <td style={labelStyle}>Description</td>
                <td style={valueStyle}>{task.description}</td>
              </tr>
              <tr>
                <td style={labelStyle}>Status</td>
                <td style={valueStyle}>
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
                        task.status === "Pending"
                          ? "rgba(227, 6, 19, 0.1)"
                          : task.status === "Completed"
                          ? "rgba(39, 174, 96, 0.1)"
                          : "rgba(255, 152, 0, 0.1)",
                      color:
                        task.status === "Pending"
                          ? "#e30613"
                          : task.status === "Completed"
                          ? "#27ae60"
                          : "#ff9800",
                      border: "1px solid",
                      borderColor:
                        task.status === "Pending"
                          ? "rgba(227, 6, 19, 0.2)"
                          : task.status === "Completed"
                          ? "rgba(39, 174, 96, 0.2)"
                          : "rgba(255, 152, 0, 0.2)",
                    }}
                  >
                    {task.status}
                  </span>
                </td>
              </tr>
              <tr>
                <td style={labelStyle}>Target Date</td>
                <td style={valueStyle}>
                  {task.due_date ? formatDate(task.due_date) : ""}
                </td>
              </tr>
              <tr>
                <td style={labelStyle}>Priority</td>
                <td style={valueStyle}>{task.priority}</td>
              </tr>
              <tr>
                <td style={labelStyle}>Project</td>
                <td style={valueStyle}>
                  {task.project?.name || task.project_name || "N/A"}
                </td>
              </tr>
              <tr>
                <td style={labelStyle}>KPI</td>
                <td style={valueStyle}>{task.kpi}</td>
              </tr>
              <tr>
                <td style={labelStyle}>Created At</td>
                <td style={valueStyle}>
                  {task.created_at ? formatDate(task.created_at) : ""}
                </td>
              </tr>
              {showGivenBy ? (
                <tr>
                  <td style={labelStyle}>Given By</td>
                  <td style={valueStyle}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <div
                        style={{
                          width: "40px",
                          height: "40px",
                          borderRadius: "50%",
                          background:
                            "linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                          fontWeight: 600,
                          fontSize: "1rem",
                          textTransform: "uppercase",
                        }}
                      >
                        {(
                          (task.GivenByFirstName?.[0] || "") +
                          (task.GivenByLastName?.[0] || "")
                        ).toUpperCase() || "U"}
                      </div>
                      <div>
                        <div
                          style={{
                            fontWeight: 600,
                            color: "#1f2937",
                            fontSize: "1rem",
                          }}
                        >
                          {`${task.GivenByFirstName || ""} ${
                            task.GivenByLastName || ""
                          }`.trim() ||
                            task.givenBy ||
                            "-"}
                        </div>
                        <div
                          style={{
                            color: "#6b7280",
                            fontSize: "0.9rem",
                            marginTop: 2,
                          }}
                        >
                          {task.GivenByEmail || task.givenByEmail || ""}
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr>
                  <td style={labelStyle}>Assigned To</td>
                  <td style={valueStyle}>{assignedTo}</td>
                </tr>
              )}
              {fileAttachment && fileAttachmentUrl && (
                <tr>
                  <td style={labelStyle}>File Attachment</td>
                  <td style={valueStyle}>
                    <a
                      href={fileAttachmentUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {fileAttachment}
                    </a>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <style>
        {`
          @keyframes fadeInModal {
            from { 
              opacity: 0; 
              transform: translateY(40px) scale(0.95);
            }
            to { 
              opacity: 1; 
              transform: translateY(0) scale(1);
            }
          }
          
          @media (max-width: 600px) {
            .modal-content {
              max-width: 98vw !important;
              margin: 20px !important;
            }
          }
          
          /* Add hover effects for table rows */
          tbody tr:hover {
            background-color: rgba(59, 130, 246, 0.02) !important;
            transition: background-color 0.2s ease;
          }
          
          /* Add subtle border between rows */
          tbody tr:not(:last-child) {
            border-bottom: 1px solid rgba(0, 0, 0, 0.05);
          }
        `}
      </style>
    </div>
  );
};

export default TaskDetailsModal;
