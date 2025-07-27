import React, { useState, useEffect } from 'react';
import { FaEye } from 'react-icons/fa';
import './TaskBoard.css';
import TaskDetailsModal from './TaskDetailsModal';
import EditTaskModal from './EditTaskModal';
import SuccessPopup from './SuccessPopup';

const statusCards = [
  { label: 'All', color: '#7b6ef6' },
  { label: 'Pending', color: '#a259e6' },
  { label: 'Planned', color: '#4fc3f7' },
  { label: 'WIP', color: '#ff9800' },
  { label: 'Completed', color: '#4caf50' },
  { label: 'Overaging', color: '#f48fb1' },
  { label: 'Delegated', color: '#ffb300' },
  { label: 'Reopen', color: '#90a4ae' },
];

function getUserIdFromLocalStorage() {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    const user = JSON.parse(userStr);
    return user.userId || user.id || user.sub;
  } catch {
    return null;
  }
}

function calculateAgeingDisplay(createdAt, status) {
  if (!createdAt) return '';
  if (status === 'Completed') return 'Not aged';

  const created = new Date(createdAt);
  const now = new Date();

  // Zero out the time for both dates to compare only the date part
  const createdDateOnly = new Date(created.getFullYear(), created.getMonth(), created.getDate());
  const nowDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffDays = Math.floor((nowDateOnly - createdDateOnly) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    // Show hours, always positive and at least 0
    const diffHrs = Math.max(0, Math.floor((now - created) / (1000 * 60 * 60)));
    return `${diffHrs} hr${diffHrs !== 1 ? 's' : ''}`;
  }
  return `${Math.max(0, diffDays)} day${diffDays !== 1 ? 's' : ''}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const TaskBoard = () => {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [tasks, setTasks] = useState([]);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionTask, setActionTask] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const userId = getUserIdFromLocalStorage();

  useEffect(() => {
    if (!userId) return;
    fetch(`http://localhost:5000/api/task/myTask/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setTasks(data);
        } else if (data && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
        } else {
          setTasks([]);
        }
      })
      .catch(() => setTasks([]));

    // Fetch employees for edit modal
    fetch('http://localhost:5000/api/auth/employees')
      .then(res => res.json())
      .then(data => {
        setEmployees(data);
      })
      .catch(err => {
        console.error('Error fetching employees:', err);
        setEmployees([]);
      });
  }, [userId]);

  const filteredTasks = selectedStatus === 'All'
    ? (Array.isArray(tasks) ? tasks : [])
    : (Array.isArray(tasks) ? tasks.filter(task => task.status === selectedStatus) : []);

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
    
    fetch(`http://localhost:5000/api/task/${actionTask.id}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentUserId: userId
      }),
    })
    .then(res => {
      if (res.ok) {
        setTasks(tasks.filter(task => task.id !== actionTask.id));
        setSuccessMessage('Task deleted successfully!');
        setShowSuccess(true);
      } else {
        console.error('Failed to delete task');
      }
    })
    .catch(err => {
      console.error('Error deleting task:', err);
    })
    .finally(() => {
      setShowActionModal(false);
      setActionTask(null);
    });
  };

  // Handle task updated
  const handleTaskUpdated = () => {
    setSuccessMessage('Task updated successfully!');
    setShowSuccess(true);
    // Refresh tasks list
    fetch(`http://localhost:5000/api/task/myTask/${userId}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setTasks(data);
        } else if (data && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
        } else {
          setTasks([]);
        }
      })
      .catch(err => {
        console.error('Error refreshing tasks:', err);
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
        <div className="action-modal-overlay" onClick={() => setShowActionModal(false)}>
          <div className="action-modal" onClick={(e) => e.stopPropagation()}>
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
              <p>What would you like to do with this task?</p>
              <div className="action-modal-buttons">
                <button 
                  className="action-edit-btn"
                  onClick={handleEditTask}
                >
                  ✏️ Edit Task
                </button>
                <button 
                  className="action-delete-btn"
                  onClick={handleDeleteTask}
                >
                  🗑️ Delete Task
                </button>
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
          <input className="taskboard-search" type="text" placeholder="Search..." />
          <button style={{ background: '#000', border: 'none', borderRadius: '8px', padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', marginLeft: 6 }}>
            <img src={require('../assets/magnifier.png')} alt="Search" style={{ width: 18, height: 18, filter: 'invert(1)' }} />
          </button>
        </div>
      </div>
      
      <div className="status-cards-row">
        {statusCards.map(card => (
          <div
            key={card.label}
            className={`status-card${selectedStatus === card.label ? ' selected' : ''}`}
            style={{
              background: card.color,
              cursor: 'pointer',
              ...(selectedStatus === card.label ? { ['--status-glow']: card.color } : {})
            }}
            onClick={() => setSelectedStatus(card.label)}
          >
            <div className="status-label">{card.label}</div>
            <div className="status-count">{
              card.label === 'All'
                ? (Array.isArray(tasks) ? tasks.length : 0)
                : (Array.isArray(tasks) ? tasks.filter(task => task.status === card.label).length : 0)
            }</div>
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
              <tr><td colSpan="7" style={{ textAlign: 'center' }}>No tasks for this status</td></tr>
            ) : (
              filteredTasks.map((task, idx) => (
                <tr key={task.id || idx}>
                  <td>{idx + 1}</td>
                  <td><b>{(task.title || task.name || '').toUpperCase()}</b></td>
                  <td>{formatDate(task.target_date)}</td>
                  <td>{calculateAgeingDisplay(task.created_at, task.status)}</td>
                  <td>
                    <div>{
                      (`${task.GivenByFirstName || ''} ${task.GivenByLastName || ''}`.trim()) ||
                      (`${task.FirstName || ''} ${task.LastName || ''}`.trim()) ||
                      task.givenBy || ''
                    }</div>
                    <div className="taskboard-email">{
                      task.GivenByEmail || task.email || task.givenByEmail || ''
                    }</div>
                  </td>
                  <td><button className="taskboard-view-btn" onClick={() => { setSelectedTask(task); setShowDetails(true); }}><FaEye /></button></td>
                  <td>
                    <button 
                      style={{ 
                        background: '#fff', 
                        border: '1px solid #e0e0e0', 
                        borderRadius: '6px', 
                        padding: '6px 10px', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onMouseOver={(e) => {
                        e.target.style.background = '#f5f5f5';
                      }}
                      onMouseOut={(e) => {
                        e.target.style.background = '#fff';
                      }}
                      onClick={() => handleActionClick(task)}
                    >
                      <img 
                        src={require('../assets/action.png')} 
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