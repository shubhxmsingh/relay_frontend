import React, { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import "./AddTaskModal.css";
import Select from "react-select";

const AddTaskModal = ({ open, onClose, onTaskCreated }) => {
  const modalRef = useRef(null);
  const overlayRef = useRef(null);
  const contentRef = useRef(null);
  const [employees, setEmployees] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("");
  const [assignType, setAssignType] = useState("members"); // "members" or "group"
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);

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

      // Get current user id first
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

      // Fetch employees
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
      setTaskType("");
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
      fetch(`${process.env.REACT_APP_BASE_URL}api/groups`, { credentials: 'include' })
        .then((res) => res.json())
        .then((data) => {
          console.log('Fetched groups:', data); // Debug log
          console.log('Current user ID:', currentUserId); // Debug log
          
          // Filter groups created by current user
          const userGroups = Array.isArray(data) ? data.filter(group => {
            console.log('Group created_by:', group.created_by, 'Type:', typeof group.created_by); // Debug log
            console.log('Current user ID:', currentUserId, 'Type:', typeof currentUserId); // Debug log
            return group.created_by === parseInt(currentUserId);
          }) : [];
          
          console.log('Filtered user groups:', userGroups); // Debug log
          
          // If user hasn't created any groups, show all groups as fallback
          if (userGroups.length === 0 && Array.isArray(data) && data.length > 0) {
            console.log('No user groups found, showing all groups as fallback');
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
    formData.append('title', title);
    formData.append('TaskType', taskType);
    formData.append('project', project);
    formData.append('target_date', targetDate);
    formData.append('description', description);
    
    // Set assigned_to based on assignType
    if (assignType === "members") {
      formData.append('assigned_to', selectedEmployee);
    } else if (assignType === "group") {
      // For group assignment, we'll need to handle this differently
      // For now, we'll assign to the first member of the group
      const selectedGroupData = groups.find(g => g.id === selectedGroup);
      if (selectedGroupData && selectedGroupData.members && selectedGroupData.members.length > 0) {
        formData.append('assigned_to', selectedGroupData.members[0].id);
        // Store group info for potential future use
        formData.append('group_id', selectedGroup);
      } else {
        setError("Selected group has no members.");
        setLoading(false);
        return;
      }
    }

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

  const groupOptions = groups.map((group) => ({
    value: group.id,
    label: `${group.groupName} (${group.members ? group.members.length : 0} members)`,
  }));

  // If no groups created by user, show all groups as fallback
  const allGroupOptions = groups.length === 0 ? [] : groupOptions;
  const hasUserGroups = groups.length > 0;
  const isShowingAllGroups = groups.length > 0 && !groups.some(g => g.created_by === parseInt(currentUserId));

  const handleAssignTypeChange = (type) => {
    setAssignType(type);
    // Clear previous selections when switching
    setSelectedEmployee("");
    setSelectedGroup("");
  };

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
                <input 
                  type="radio" 
                  name="assignType" 
                  checked={assignType === "group"}
                  onChange={() => handleAssignTypeChange("group")}
                /> Group
              </label>
              <label>
                <input 
                  type="radio" 
                  name="assignType" 
                  checked={assignType === "members"}
                  onChange={() => handleAssignTypeChange("members")}
                /> Members
              </label>
            </div>
            <label>
              <span className="label-row">
                {assignType === "group" ? "Choose Group" : "Choose Employee"}<span className="required">*</span>
              </span>
              {assignType === "group" ? (
                <>
                  <Select
                    className="modal-select"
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
                  {!loadingGroups && !hasUserGroups && (
                    <div style={{ 
                      marginTop: "8px", 
                      fontSize: "14px", 
                      color: "#6b7280",
                      fontStyle: "italic"
                    }}>
                      You haven't created any groups yet, but you can assign tasks to existing groups. To create your own groups, go to the Groups page.
                    </div>
                  )}
                  {!loadingGroups && isShowingAllGroups && (
                    <div style={{ 
                      marginTop: "8px", 
                      fontSize: "14px", 
                      color: "#4ade80",
                      fontStyle: "italic"
                    }}>
                      Showing all available groups since you haven't created any yet.
                    </div>
                  )}
                </>
              ) : (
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
