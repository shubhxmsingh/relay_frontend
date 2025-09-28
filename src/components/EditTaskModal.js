import React, { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import "./AddTaskModal.css";
import "./ResponsiveModal.css";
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

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("");
  const [projectId, setProjectId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [status, setStatus] = useState("Pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [employeeList, setEmployeeList] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setPriority(task.priority || "");

      const rawProjectId =
        task.project_id ??
        task.projectId ??
        (typeof task.project === "object" && task.project
          ? task.project.id ?? task.project.project_id
          : undefined);

      setProjectId(
        rawProjectId !== null && rawProjectId !== undefined
          ? String(rawProjectId)
          : ""
      );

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
      setSelectedEmployee(
        task.assigned_to !== null && task.assigned_to !== undefined
          ? String(task.assigned_to)
          : ""
      );
      setStatus(task.status || "Pending");
      setError("");
    } else {
      setTitle("");
      setPriority("");
      setProjectId("");
      setProjectName("");
      setTargetDate("");
      setDescription("");
      setSelectedEmployee("");
      setStatus("Pending");
      setError("");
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

    if (!task?.id) {
      setError("Task reference is missing.");
      return;
    }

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

  const employeeOptions = useMemo(
    () =>
      employeeList.map((emp) => ({
        value: emp.id,
        label: `${emp.FirstName} ${emp.LastName} (${emp.email})`,
      })),
    [employeeList]
  );

  const projectOptions = useMemo(() => {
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
      <div ref={contentRef} className="modal-content modal-content-responsive">
        <button
          className="modal-close modal-close-responsive"
          onClick={handleClose}
          type="button"
        >
          &times;
        </button>
        <div className="modal-header-responsive gradient-header">
          <h2 className="modal-title-responsive">Edit Task</h2>
          <div className="modal-subtitle">Update the task details</div>
        </div>
        <div className="modal-body-responsive modal-scrollable-content">
          <form
            id="edit-task-form"
            className="add-task-form modal-form-responsive"
            onSubmit={handleSubmit}
          >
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
            <div className="modal-row modal-form-row-responsive">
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
                  className="react-select-container"
                  classNamePrefix="react-select"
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
                  isLoading={loadingProjects}
                  isSearchable
                  isClearable
                  styles={{
                    container: (base) => ({
                      ...base,
                      marginTop: "2px",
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
            <div className="modal-row modal-form-row-responsive">
              <label>
                <span className="label-row">
                  Status<span className="required">*</span>
                </span>
                <Select
                  className="react-select-container"
                  classNamePrefix="react-select"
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
                      marginTop: "2px",
                    }),
                  }}
                />
              </label>
              <label>
                <span className="label-row">
                  Assign Employee<span className="required">*</span>
                </span>
                <Select
                  className="react-select-container"
                  classNamePrefix="react-select"
                  options={employeeOptions}
                  value={
                    employeeOptions.find(
                      (opt) => String(opt.value) === selectedEmployee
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
                      marginTop: "2px",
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
            {error && <div className="modal-error-responsive">{error}</div>}
          </form>
        </div>
        <div className="modal-footer-responsive">
          <button
            type="submit"
            form="edit-task-form"
            className="modal-btn-primary-responsive"
            disabled={loading}
          >
            {loading ? "Updating..." : "Update Task"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditTaskModal;
