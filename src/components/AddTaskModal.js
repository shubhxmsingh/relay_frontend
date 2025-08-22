import React, { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import "./AddTaskModal.css";
import Select from "react-select";

const AddTaskModal = ({ open, onClose, onTaskCreated }) => {
  const modalRef = useRef(null);
  const overlayRef = useRef(null);
  const contentRef = useRef(null);
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  // New state for form fields
  const [title, setTitle] = useState("");
  const [taskType, setTaskType] = useState("");
  const [project, setProject] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);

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
      fetch(`${process.env.REACT_APP_BASE_URL}api/auth/employees`)
        .then((res) => res.json())
        .then((data) => {
          setEmployees(data);
          setLoadingEmployees(false);
        })
        .catch((err) => {
          console.error("Failed to fetch employees", err);
          setLoadingEmployees(false);
        });
      // Get current user id
      try {
        const stored = localStorage.getItem('user');
        if (stored) {
          const u = JSON.parse(stored);
          setCurrentUserId(u.userId || u.id || u.sub || null);
        } else {
          fetch(`${process.env.REACT_APP_BASE_URL}api/auth/me`, { credentials: 'include' })
            .then(r => r.json())
            .then(d => setCurrentUserId(d?.user?.userId || d?.user?.id || d?.user?.sub || null))
            .catch(() => {});
        }
      } catch {}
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
      setSelectedEmployee(""); // Reset selection when modal closes
      setTitle("");
      setTaskType("");
      setProject("");
      setTargetDate("");
      setDescription("");
      setFile(null);
      setError("");
    }
  }, [open]);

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
      onComplete: onClose,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (!targetDate) {
      setError("Target End Date is required.");
      setLoading(false);
      return;
    }
    // Submit button animation
    const submitBtn = e.target.querySelector(".modal-submit");
    gsap.to(submitBtn, {
      scale: 0.95,
      duration: 0.1,
      yoyo: true,
      repeat: 1,
      ease: "power2.out",
    });

    // Prepare FormData
    const formData = new FormData();
    formData.append('title', title);
    formData.append('TaskType', taskType);
    formData.append('project', project);
    formData.append('target_date', targetDate);
    formData.append('description', description);
    formData.append('assigned_to', selectedEmployee);
    // Set creator from logged-in user
    if (currentUserId) {
      formData.append('created_by', String(currentUserId));
    }
    formData.append('department_id', '1'); // Replace as needed
    formData.append('status', 'Pending'); // Default status
    formData.append('kpi', ''); // Set as needed
    if (file) {
      formData.append("file", file);
    }

    try {
      const response = await fetch(`${process.env.REACT_APP_BASE_URL}api/task/createTask`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (response.status === 201) {
        if (onTaskCreated) onTaskCreated();
        handleClose();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to create task");
      }

      if (onTaskCreated) onTaskCreated();
      handleClose();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const employeeOptions = employees.map((emp) => ({
    value: emp.id,
    label: `${emp.FirstName} ${emp.LastName} (${emp.email})`,
  }));

  return (
    <div ref={overlayRef} className="modal-overlay" style={{ display: "none" }}>
      <div ref={contentRef} className="modal-content">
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
          <h2 className="modal-title">Add Task</h2>
          <div className="modal-subtitle">
            Add the required details for the new Tasks
          </div>
        </div>
        <div style={{ padding: "32px", background: "#fafbfc" }}>
          <form className="add-task-form" onSubmit={handleSubmit}>
            <label>
              <span className="label-row">
                Add Task<span className="required">*</span>
              </span>
              <input
                type="text"
                placeholder="Add Task"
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
                  placeholder="Select Task"
                  required
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value)}
                />
              </label>
              <label>
                <span className="label-row">Project</span>
                <input
                  type="text"
                  placeholder="Select Project"
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                />
              </label>
              <label>
                <span className="label-row">
                  Target End Date<span className="required">*</span>
                </span>
                <input
                  type="date"
                  placeholder="Select a date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  required
                />
              </label>
            </div>
            <div className="modal-row radio-row">
              <label>
                <input type="radio" name="assignType" /> Group
              </label>
              <label>
                <input type="radio" name="assignType" defaultChecked /> Members
              </label>
            </div>
            <label>
              <span className="label-row">
                Choose Employee<span className="required">*</span>
              </span>
              <Select
                className="modal-select"
                options={employeeOptions}
                value={
                  employeeOptions.find(
                    (opt) => opt.value === selectedEmployee
                  ) || null
                }
                onChange={(option) =>
                  setSelectedEmployee(option ? option.value : "")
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
            <label>
              <span className="label-row">Description</span>
              <textarea
                placeholder="Add Description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label>
              <span className="label-row">Choose File</span>
              <input type="file" onChange={(e) => setFile(e.target.files[0])} />
            </label>
            <div className="modal-submit-row">
              <button type="submit" className="modal-submit" disabled={loading}>
                {loading ? "Creating..." : "Add Task"}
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

export default AddTaskModal;
