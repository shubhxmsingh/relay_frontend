import React, { useEffect, useRef, useState, useContext } from "react";
import { gsap } from "gsap";
import { useNavigate } from "react-router-dom";
import "./AddTaskModal.css";
import "./ResponsiveModal.css";
import Select from "react-select";
import { NotificationsContext } from "../context/NotificationsContext";
import getApiUrl from "../utils/api";

const AddTaskModal = ({ open, onClose, onTaskCreated }) => {
  const overlayRef = useRef(null);
  const contentRef = useRef(null);
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [groups, setGroups] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("");
  const [assignType, setAssignType] = useState("members"); // "members" or "group"
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);

  // New state for form fields
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("");
  const [project, setProject] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const { addNotification } = useContext(NotificationsContext);

  // Handle project selection
  const handleProjectChange = (selectedOption) => {
    if (selectedOption && selectedOption.value === "create_project") {
      // Navigate to Project page to create new project
      onClose(); // Close the modal first
      navigate("/project");
    } else {
      setProject(selectedOption ? selectedOption.value : "");
    }
  };

  // Prepare project options for dropdown
  const projectOptions = [
    { value: "", label: "Select Project" },
    ...projects.map((project) => ({
      value: project.id,
      label: project.name,
    })),
    {
      value: "create_project",
      label: "+ Create New Project",
      className: "create-project-option",
    },
  ];

  const priorityOptions = [
    { value: "important", label: "Important" },
    { value: "high", label: "High" },
    { value: "medium", label: "Medium" },
    { value: "low", label: "Low" },
  ];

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

      // Always resolve current user from server to avoid stale localStorage
      fetch(getApiUrl("api/auth/me"), { credentials: "include" })
        .then((r) => r.json())
        .then((d) =>
          setCurrentUserId(
            d?.user?.userId || d?.user?.id || d?.user?.sub || null
          )
        )
        .catch(() => {
          // Best-effort fallback to localStorage if server fails
          try {
            const stored = localStorage.getItem("user");
            if (stored) {
              const u = JSON.parse(stored);
              setCurrentUserId(u.userId || u.id || u.sub || null);
            }
          } catch {}
        });

      // Fetch employees
      setLoadingEmployees(true);
      fetch(getApiUrl("api/auth/employees"), { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          setEmployees(data);
          setLoadingEmployees(false);
        })
        .catch((err) => {
          console.error("Failed to fetch employees", err);
          setLoadingEmployees(false);
        });

      // Fetch projects
      setLoadingProjects(true);
      fetch(getApiUrl("api/project"), { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          setProjects(data);
          setLoadingProjects(false);
        })
        .catch((err) => {
          console.error("Failed to fetch projects", err);
          setLoadingProjects(false);
        });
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
      setSelectedGroup(""); // Reset group selection
      setAssignType("members"); // Reset to default
      setTitle("");
      setPriority("");
      setProject("");
      setTargetDate("");
      setDescription("");
      setFile(null);
      setError("");
    }
  }, [open]);

  // Fetch groups when assignType changes to "group"
  useEffect(() => {
    if (assignType === "group" && currentUserId) {
      setLoadingGroups(true);
      fetch(getApiUrl("api/group"), { credentials: "include" })
        .then((res) => res.json())
        .then((data) => {
          // Filter groups created by current user
          const userGroups = Array.isArray(data)
            ? data.filter((group) => {
                return group.created_by === parseInt(currentUserId);
              })
            : [];

          // If user hasn't created any groups, show all groups as fallback
          if (
            userGroups.length === 0 &&
            Array.isArray(data) &&
            data.length > 0
          ) {
            setGroups(data);
          } else {
            setGroups(userGroups);
          }

          setLoadingGroups(false);
        })
        .catch((err) => {
          console.error("Failed to fetch groups", err);
          setLoadingGroups(false);
        });
    }
  }, [assignType, currentUserId]);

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

    if (!priority) {
      setError("Please select a priority level.");
      setLoading(false);
      return;
    }

    if (!targetDate) {
      setError("Target End Date is required.");
      setLoading(false);
      return;
    }

    // Validate selection based on assignType
    if (assignType === "members" && !selectedEmployee) {
      setError("Please select an employee.");
      setLoading(false);
      return;
    }

    if (assignType === "group" && !selectedGroup) {
      setError("Please select a group.");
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
    formData.append("title", title);
    formData.append("priority", priority);
    formData.append("project_id", project);
    formData.append("due_date", targetDate);
    formData.append("description", description);

    // Set assigned_to based on assignType
    if (assignType === "members") {
      formData.append("assigned_to", selectedEmployee);
    } else if (assignType === "group") {
      // For group assignment, we'll need to handle this differently
      // For now, we'll assign to the first member of the group
      const selectedGroupData = groups.find((g) => g.id === selectedGroup);
      if (
        selectedGroupData &&
        selectedGroupData.members &&
        selectedGroupData.members.length > 0
      ) {
        formData.append("assigned_to", selectedGroupData.members[0].id);
        // Store group info for potential future use
        formData.append("group_id", selectedGroup);
      } else {
        setError("Selected group has no members.");
        setLoading(false);
        return;
      }
    }

    // Set creator from logged-in user (guarantee from server if missing)
    let creatorId = currentUserId;
    if (!creatorId) {
      try {
        const meRes = await fetch(getApiUrl("api/auth/me"), {
          credentials: "include",
        });
        const me = await meRes.json();
        creatorId = me?.user?.userId || me?.user?.id || me?.user?.sub || null;
      } catch {}
    }
    if (creatorId) {
      formData.append("created_by", String(creatorId));
    }
    formData.append("department_id", "1"); // Replace as needed
    formData.append("status", "Pending"); // Default status
    formData.append("kpi", ""); // Set as needed
    if (file) {
      formData.append("file", file);
    }

    try {
      const response = await fetch(getApiUrl("api/task/createTask"), {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (response.status === 201) {
        try {
          const data = await response.json();
          let assignerName;
          try {
            const meRes = await fetch(getApiUrl("api/auth/me"), {
              credentials: "include",
            });
            const me = await meRes.json();
            assignerName = me?.user
              ? `${me.user.FirstName || ""} ${me.user.LastName || ""}`.trim()
              : undefined;
          } catch {}
          // Notify the assignee with assigner name (only when assigning to someone else)
          if (assignType === "members" && selectedEmployee) {
            // Resolve creator id if missing
            let creatorIdSafe = creatorId;
            if (!creatorIdSafe) {
              try {
                const meRes2 = await fetch(getApiUrl("api/auth/me"), {
                  credentials: "include",
                });
                const me2 = await meRes2.json();
                creatorIdSafe =
                  me2?.user?.userId || me2?.user?.id || me2?.user?.sub || null;
              } catch {}
            }
            if (
              !creatorIdSafe ||
              String(selectedEmployee) !== String(creatorIdSafe)
            ) {
              addNotification({
                type: "task_assigned",
                title: "New task assigned",
                message: title
                  ? `"${title}" has been assigned to you.`
                  : "A new task has been assigned to you.",
                meta: {
                  taskId: data?.task?.id || data?.id,
                  assignedToId: selectedEmployee,
                  taskTitle: title,
                  assignerName,
                },
                targetUserId: selectedEmployee,
              });
            }
          }
        } catch {}
        if (onTaskCreated) onTaskCreated();
        handleClose();
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to create task");
      }

      try {
        const data = await response.json();
        addNotification({
          type: "task_created",
          title: "Task created",
          message: title
            ? `"${title}" has been created.`
            : "A new task has been created.",
          meta: { taskId: data?.task?.id || data?.id },
        });
      } catch {}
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

  const groupOptions = groups.map((group) => ({
    value: group.id,
    label: `${group.groupName} (${
      group.members ? group.members.length : 0
    } members)`,
  }));

  // If no groups created by user, show all groups as fallback
  const allGroupOptions = groups.length === 0 ? [] : groupOptions;
  const hasUserGroups = groups.length > 0;
  const isShowingAllGroups =
    groups.length > 0 &&
    !groups.some((g) => g.created_by === parseInt(currentUserId));

  const handleAssignTypeChange = (type) => {
    setAssignType(type);
    // Clear previous selections when switching
    setSelectedEmployee("");
    setSelectedGroup("");
  };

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
        >
          &times;
        </button>
        <div className="modal-header-responsive gradient-header">
          <h2 className="modal-title-responsive">Add Task</h2>
          <div className="modal-subtitle">
            Add the required details for the new Tasks
          </div>
        </div>
        <div className="modal-body-responsive modal-scrollable-content">
          <form
            id="add-task-form"
            className="add-task-form modal-form-responsive"
            onSubmit={handleSubmit}
          >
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
                  Priority<span className="required">*</span>
                </span>
                <Select
                  options={priorityOptions}
                  value={
                    priorityOptions.find(
                      (option) => option.value === priority
                    ) || null
                  }
                  onChange={(option) =>
                    setPriority(option ? option.value : "")
                  }
                  placeholder="Select Priority"
                  className="react-select-container"
                  classNamePrefix="react-select"
                  isSearchable={false}
                  styles={{
                    container: (base) => ({
                      ...base,
                      marginTop: "2px",
                    }),
                  }}
                />
              </label>
              <label>
                <span className="label-row">Project</span>
                <Select
                  options={projectOptions}
                  value={projectOptions.find(
                    (option) => option.value === project
                  )}
                  onChange={handleProjectChange}
                  placeholder="Select Project"
                  isLoading={loadingProjects}
                  isSearchable={true}
                  className="react-select-container"
                  classNamePrefix="react-select"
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
                <input
                  type="radio"
                  name="assignType"
                  checked={assignType === "group"}
                  onChange={() => handleAssignTypeChange("group")}
                />{" "}
                Group
              </label>
              <label>
                <input
                  type="radio"
                  name="assignType"
                  checked={assignType === "members"}
                  onChange={() => handleAssignTypeChange("members")}
                />{" "}
                Members
              </label>
            </div>
            <label>
              <span className="label-row">
                {assignType === "group" ? "Choose Group" : "Choose Employee"}
                <span className="required">*</span>
              </span>
              {assignType === "group" ? (
                <>
                  <Select
                    className="react-select-container"
                    classNamePrefix="react-select"
                    options={allGroupOptions}
                    value={
                      allGroupOptions.find(
                        (opt) => opt.value === selectedGroup
                      ) || null
                    }
                    onChange={(option) =>
                      setSelectedGroup(option ? option.value : "")
                    }
                    isLoading={loadingGroups}
                    placeholder={
                      loadingGroups
                        ? "Loading groups..."
                        : hasUserGroups
                        ? "Select or search group..."
                        : "No groups available"
                    }
                    isDisabled={!hasUserGroups}
                    isClearable
                    styles={{
                      container: (base) => ({
                        ...base,
                        marginTop: "2px",
                      }),
                    }}
                  />
                  {!loadingGroups && !hasUserGroups && (
                    <div
                      style={{
                        marginTop: "8px",
                        fontSize: "14px",
                        color: "#6b7280",
                        fontStyle: "italic",
                      }}
                    >
                      You haven't created any groups yet, but you can assign
                      tasks to existing groups. To create your own groups, go to
                      the Groups page.
                    </div>
                  )}
                  {!loadingGroups && isShowingAllGroups && (
                    <div
                      style={{
                        marginTop: "8px",
                        fontSize: "14px",
                        color: "#4ade80",
                        fontStyle: "italic",
                      }}
                    >
                      Showing all available groups since you haven't created any
                      yet.
                    </div>
                  )}
                </>
              ) : (
                <Select
                  className="react-select-container"
                  classNamePrefix="react-select"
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
                      marginTop: "2px",
                    }),
                  }}
                />
              )}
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
            {error && <div className="modal-error-responsive">{error}</div>}
          </form>
        </div>
        <div className="modal-footer-responsive">
          <button
            type="submit"
            form="add-task-form"
            className="modal-btn-primary-responsive"
            disabled={loading}
          >
            {loading ? "Creating..." : "Add Task"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddTaskModal;
