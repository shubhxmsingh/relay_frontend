import React, { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import "./AddTaskModal.css";
import Select from "react-select";
import getApiUrl from "../utils/api";

const EditTaskModal = ({
  open,
  onClose,
  onTaskUpdated,
  task,
  employees = [],
}) => {
  const overlayRef = useRef(null);
  const contentRef = useRef(null);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("");
  const [projectId, setProjectId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [employeeList, setEmployeeList] = useState(
    Array.isArray(employees) ? employees : []
  );
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // Initialize form with task data when task changes
  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setPriority(task.priority || task.TaskType || "");
      const incomingProjectId =
        task?.project_id ??
        task?.ProjectId ??
        task?.projectId ??
        (task?.project && typeof task.project === "object"
          ? task.project.id
          : undefined);
      setProjectId(incomingProjectId != null ? String(incomingProjectId) : "");
      const incomingProjectName =
        task?.project_name ||
        (task?.project && typeof task.project === "object"
          ? task.project.name
          : undefined) ||
        (typeof task?.project === "string" ? task.project : "");
      setProjectName(incomingProjectName || "");
      setTargetDate(
        task.due_date ? new Date(task.due_date).toISOString().split("T")[0] : ""
      );
      setDescription(task.description || "");
      setSelectedEmployee(task.assigned_to ? task.assigned_to.toString() : "");
      setStatus(task.status || "Pending");
    }
  }, [task]);

  useEffect(() => {
    if (open) {
      // Show modal with animation
      gsap.set(overlayRef.current, { display: "flex" });
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: "power2.out" }
      );

      gsap.fromTo(
        contentRef.current,
        {
          opacity: 0,
          y: -50,
          scale: 0.9,
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.4,
          ease: "back.out(1.7)",
          delay: 0.1,
        }
      );

      setLoadingEmployees(true);
      fetch(getApiUrl("api/auth/employees"), { credentials: "include" })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          setEmployeeList(Array.isArray(data) ? data : []);
          setLoadingEmployees(false);
        })
        .catch((err) => {
          console.error("Failed to fetch employees", err);
          setEmployeeList([]);
          setLoadingEmployees(false);
        });

      setLoadingProjects(true);
      fetch(getApiUrl("api/project"), { credentials: "include" })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          setProjects(Array.isArray(data) ? data : []);
          setLoadingProjects(false);
        })
        .catch((err) => {
          console.error("Failed to fetch projects", err);
          setProjects([]);
          setLoadingProjects(false);
        });

      // Resolve current user for permissions (assignee-only status change)
      fetch(getApiUrl("api/auth/me"), { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) =>
          setCurrentUserId(
            d?.user?.userId || d?.user?.id || d?.user?.sub || null
          )
        )
        .catch(() => {});
    } else {
      // Hide modal with animation
      gsap.to(contentRef.current, {
        opacity: 0,
        y: -30,
        scale: 0.95,
        duration: 0.2,
        ease: "power2.in",
      });

      gsap.to(overlayRef.current, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        delay: 0.1,
        onComplete: () => {
          gsap.set(overlayRef.current, { display: "none" });
        },
      });
    }
  }, [open]);

  useEffect(() => {
    if (Array.isArray(employees)) {
      setEmployeeList(employees);
    }
  }, [employees]);

  const handleClose = () => {
    // Animate close before calling onClose
    gsap.to(contentRef.current, {
      opacity: 0,
      y: -30,
      scale: 0.95,
      duration: 0.2,
      ease: "power2.in",
    });

    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.3,
      ease: "power2.in",
      delay: 0.1,
      onComplete: () => {
        gsap.set(overlayRef.current, { display: "none" });
        onClose();
      },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const previousStatus = task?.status || "";
      const currentUser = JSON.parse(localStorage.getItem("user")) || {};
      const currentUserIdLocal = currentUser?.userId || currentUser?.id;
      const effectiveUserId = currentUserId || currentUserIdLocal;
      const isAssignee =
        task && String(task.assigned_to) === String(effectiveUserId);
      const normalizedAssignedTo = selectedEmployee
        ? selectedEmployee
        : task?.assigned_to || null;
      const normalizedProjectId = projectId || null;

      const requestBody = {
        title,
        priority: priority,
        project_id: normalizedProjectId || null,
        due_date: targetDate,
        description,
        assigned_to: normalizedAssignedTo || null,
        // Only assignee can change status; editors cannot
        status: isAssignee ? status : previousStatus,
        department_id: null,
        kpi: null,
        currentUserId: effectiveUserId,
      };

      const response = await fetch(getApiUrl(`api/task/${task.id}`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
        credentials: "include",
      });

      if (response.status === 200) {
        if (onTaskUpdated) onTaskUpdated();
        // Server will create notifications (updated/status-changed/reassigned)
        handleClose();
        return;
      }

      if (!response.ok) {
        let message = "Failed to update task";
        try {
          const errorData = await response.json();
          message = errorData.error || errorData.message || message;
        } catch (parseError) {
          try {
            const text = await response.text();
            if (text) {
              message = text;
            }
          } catch {}
        }
        throw new Error(message);
      }

      if (onTaskUpdated) onTaskUpdated();
      // Notifications are handled by the server; no client emit to avoid duplicates
      handleClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const employeeOptions = employeeList.map((emp) => ({
    value: emp.id,
    label: `${emp.FirstName} ${emp.LastName} (${emp.email})`,
  }));

  const projectOptions = React.useMemo(() => {
    const base = Array.isArray(projects)
      ? projects.map((proj) => ({
          value: String(proj.id),
          label: proj.name || `Project #${proj.id}`,
        }))
      : [];

    if (projectId && base.every((opt) => opt.value !== projectId)) {
      base.unshift({
        value: String(projectId),
        label: projectName || `Project #${projectId}`,
      });
    }

    return base;
  }, [projects, projectId, projectName]);

  const statusOptions = [
    { value: "Pending", label: "Pending" },
    { value: "Planned", label: "Planned" },
    { value: "WIP", label: "WIP" },
    { value: "Completed", label: "Completed" },
    { value: "Overaging", label: "Overaging" },
    { value: "Delegated", label: "Delegated" },
    { value: "Reopen", label: "Reopen" },
  ];

  return (
    <div
      ref={overlayRef}
      className="modal-overlay modal-overlay-responsive"
      style={{ display: "none" }}
    >
      <div
        ref={contentRef}
        className="modal-content modal-content-responsive"
        style={{
          maxHeight: "90vh",
          width: "min(720px, 95vw)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <button className="modal-close" onClick={handleClose}>
          &times;
        </button>
        <div
          style={{
            background: "linear-gradient(135deg, #6c757d 0%, #868e96 100%)",
            padding: "32px 32px 24px 32px",
            color: "white",
            textAlign: "center",
            position: "relative",
          }}
        >
          <h2 className="modal-title">Edit Task</h2>
          <div className="modal-subtitle">Update the task details</div>
        </div>
        <div
          style={{
            padding: "24px 24px 16px 24px",
            background: "#fafbfc",
            flex: 1,
            overflowY: "auto",
          }}
        >
          <form className="add-task-form" onSubmit={handleSubmit}>
            <label>
              <span className="label-row">
                Task Title<span className="required">*</span>
              </span>
              <input
                type="text"
                placeholder="Task Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <div className="modal-row">
              <label>
                <span className="label-row">
                  Task Type<span className="required">*</span>
                </span>
                <input
                  type="text"
                  placeholder="Select Task Type"
                  required
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                />
              </label>
              <label>
                <span className="label-row">Project</span>
                <Select
                  className="modal-select"
                  options={projectOptions}
                  value={
                    projectOptions.find((opt) => opt.value === projectId) ||
                    null
                  }
                  onChange={(option) => {
                    if (option && option.value != null) {
                      setProjectId(String(option.value));
                      setProjectName(option.label || "");
                    } else {
                      setProjectId("");
                      setProjectName("");
                    }
                  }}
                  placeholder="Select Project"
                  isClearable
                  isSearchable
                  isLoading={loadingProjects}
                  styles={{
                    container: (base) => ({
                      ...base,
                      marginTop: "0.3rem",
                      marginBottom: "0.7rem",
                    }),
                    control: (base) => ({
                      ...base,
                      borderRadius: "6px",
                      border: "1px solid #d3d3d3",
                      fontSize: "1rem",
                      minHeight: "44px",
                      boxShadow: "0 2px 8px rgba(60,60,120,0.04)",
                    }),
                  }}
                />
              </label>
              <label>
                <span className="label-row">Target End Date</span>
                <input
                  type="date"
                  placeholder="Select a date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </label>
            </div>
            <div className="modal-row">
              <label>
                <span className="label-row">
                  Status<span className="required">*</span>
                </span>
                <Select
                  className="modal-select"
                  options={statusOptions}
                  value={
                    statusOptions.find((opt) => opt.value === status) || null
                  }
                  onChange={(option) =>
                    setStatus(option ? option.value : "Pending")
                  }
                  placeholder="Select status..."
                  styles={{
                    container: (base) => ({
                      ...base,
                      marginTop: "0.3rem",
                      marginBottom: "0.7rem",
                    }),
                    control: (base) => ({
                      ...base,
                      borderRadius: "6px",
                      border: "1px solid #d3d3d3",
                      fontSize: "1rem",
                      minHeight: "44px",
                      boxShadow: "0 2px 8px rgba(60,60,120,0.04)",
                    }),
                  }}
                />
              </label>
              <label>
                <span className="label-row">
                  Assign Employee<span className="required">*</span>
                </span>
                <Select
                  className="modal-select"
                  options={employeeOptions}
                  value={
                    employeeOptions.find(
                      (opt) => opt.value.toString() === selectedEmployee
                    ) || null
                  }
                  onChange={(option) =>
                    setSelectedEmployee(
                      option && option.value != null ? String(option.value) : ""
                    )
                  }
                  isLoading={loadingEmployees}
                  placeholder={
                    loadingEmployees
                      ? "Loading employees..."
                      : "Select or search employee..."
                  }
                  isClearable
                  styles={{
                    container: (base) => ({
                      ...base,
                      marginTop: "0.3rem",
                      marginBottom: "0.7rem",
                    }),
                    control: (base) => ({
                      ...base,
                      borderRadius: "6px",
                      border: "1px solid #d3d3d3",
                      fontSize: "1rem",
                      minHeight: "44px",
                      boxShadow: "0 2px 8px rgba(60,60,120,0.04)",
                    }),
                  }}
                />
              </label>
            </div>
            <label>
              <span className="label-row">Description</span>
              <textarea
                placeholder="Add Description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <div className="modal-submit-row">
              <button type="submit" className="modal-submit" disabled={loading}>
                {loading ? "Updating..." : "Update Task"}
              </button>
            </div>
            {error && (
              <div
                className="error"
                style={{ color: "red", marginTop: "10px" }}
              >
                {error}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditTaskModal;
