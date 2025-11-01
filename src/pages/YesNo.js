import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import CreateYesNoModal from '../components/CreateYesNoModal';
import './YesNo.css';
import DashboardLayout from '../layouts/DashboardLayout';

const YesNo = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('planning');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filterFreq, setFilterFreq] = useState('All');
  const [search, setSearch] = useState('');
  const [yesNoList, setYesNoList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [user, setUser] = useState('BARUN GHOSH-ASST TO CAT HEAD');
  const [depHide, setDepHide] = useState(false);
  const [depShow, setDepShow] = useState(true);
  const [locHide, setLocHide] = useState(false);
  const [locShow, setLocShow] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [editingPlannedId, setEditingPlannedId] = useState(null);
  const [editingPlannedTimes, setEditingPlannedTimes] = useState({ from: '', to: '' });
  const [editingExecutionId, setEditingExecutionId] = useState(null);
  const [editingExecutionData, setEditingExecutionData] = useState({
    actualSubject: '',
    actualFromTime: '',
    actualToTime: '',
    plannedQty: '',
    actualQty: '',
    marks: '',
    yesStatus: false,
    noStatus: false,
  });
  const [todayDate] = useState(new Date()); // Today's date for filtering

  // Get today's date formatted (YYYY-MM-DD)
  const getTodayDateString = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Filter Yes/No items for today (or specific date for recurring items)
  const filterForToday = (items) => {
    const todayStr = getTodayDateString();
    return items.filter((item) => {
      if (!item.occurrenceDate) {
        return !item.isRecurring; // Show non-recurring items
      }
      const itemDateStr = new Date(item.occurrenceDate).toISOString().split('T')[0];
      return itemDateStr === todayStr;
    });
  };

  // Fetch Yes/No list from backend
  const fetchYesNoList = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:5000/api/yesno/list', {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setYesNoList(data.data || []);
      } else {
        setError(data.message || 'Failed to fetch Yes/No list');
      }
    } catch (err) {
      console.error('Error fetching Yes/No list:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchYesNoList();
  }, []);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/departments', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch departments: ${response.status}`);
        }

        const data = await response.json();
        if (Array.isArray(data)) {
          setDepartments(data);
        }
      } catch (deptErr) {
        console.error('Error fetching departments:', deptErr);
      }
    };

    fetchDepartments();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'planning' || tab === 'execution') setActiveTab(tab);
  }, [location.search]);

  const frequencyMap = yesNoList.reduce(
    (acc, item) => {
      const freq = (item.frequency || '').trim();
      if (freq) {
        acc[freq] = (acc[freq] || 0) + 1;
      }
      acc.All += 1;
      return acc;
    },
    { All: 0 }
  );

  const frequencyFilters = [
    { label: 'All', count: frequencyMap.All || 0, color: '#a855f7' },
    { label: 'Daily', count: frequencyMap.Daily || 0, color: '#3b82f6' },
    { label: 'Weekly', count: frequencyMap.Weekly || 0, color: '#f97316' },
    { label: 'Monthly', count: frequencyMap.Monthly || 0, color: '#22c55e' },
    { label: 'Quarterly', count: frequencyMap.Quarterly || 0, color: '#ec4899' },
    { label: 'Yearly', count: frequencyMap.Yearly || 0, color: '#9ca3af' },
  ];

  // Filter for today's items first, then apply frequency and search filters
  const todayItems = filterForToday(yesNoList);

  const filteredList = todayItems.filter((item) => {
    const frequencyValue = (item.frequency || '').trim();
    if (filterFreq !== 'All' && frequencyValue !== filterFreq) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleModalSubmit = (createdYesNo) => {
    if (createdYesNo) {
      setYesNoList((prev) => [createdYesNo, ...prev]);
    }
    setShowCreateModal(false);
  };

  // Planning: Save planned times
  const handleSavePlanning = async (id) => {
    if (!editingPlannedTimes.from || !editingPlannedTimes.to) {
      alert('Please enter both planned times');
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/yesno/${id}/save-planning`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          plannedFromTime: editingPlannedTimes.from,
          plannedToTime: editingPlannedTimes.to,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setYesNoList((prev) =>
          prev.map((item) => (item.id === id ? data.data : item))
        );
        setEditingPlannedId(null);
        setEditingPlannedTimes({ from: '', to: '' });
        alert('Planned time saved successfully!');
      } else {
        alert(data.message || 'Failed to save planned time');
      }
    } catch (error) {
      console.error('Error saving planning:', error);
      alert('Error saving planned time');
    }
  };

  // Execution: Save execution data
  const handleSaveExecution = async (id) => {
    try {
      const response = await fetch(`http://localhost:5000/api/yesno/${id}/save-execution`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(editingExecutionData),
      });

      const data = await response.json();
      if (data.success) {
        // Update current item
        setYesNoList((prev) =>
          prev.map((item) => (item.id === id ? data.data : item))
        );

        // If next occurrence was created, add it to the list
        if (data.nextOccurrence && data.nextOccurrence.success) {
          setYesNoList((prev) => [data.nextOccurrence.data, ...prev]);
        }

        setEditingExecutionId(null);
        setEditingExecutionData({
          actualSubject: '',
          actualFromTime: '',
          actualToTime: '',
          plannedQty: '',
          actualQty: '',
          marks: '',
          yesStatus: false,
          noStatus: false,
        });
        alert('Execution saved successfully!');
      } else {
        alert(data.message || 'Failed to save execution');
      }
    } catch (error) {
      console.error('Error saving execution:', error);
      alert('Error saving execution');
    }
  };

  return (
    <DashboardLayout>
      {activeTab === 'planning' ? (
        /* PLANNING VIEW */
        <div className="yesno-planning-container">
          {/* Date Header */}
          <div className="yesno-date-header">
            <span className="yesno-date-label">Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
          </div>

          {/* Header */}
          <div className="yesno-planning-header">
            <h1 className="yesno-planning-title">(My Yes/No) B&M-{user}</h1>
            <div className="yesno-planning-actions">
              <button className="yesno-btn-bulk">Bulk Upload</button>
              <button
                className="yesno-btn-create"
                onClick={() => setShowCreateModal(true)}
              >
                Create Yes/No
              </button>
              <button className="yesno-btn-export">📊 Export Data</button>
            </div>
          </div>

          {/* Frequency Filter Pills */}
          <div className="yesno-planning-filters">
            {frequencyFilters.map((filter) => (
              <button
                key={filter.label}
                className={`yn-freq-pill ${filterFreq === filter.label ? 'active' : ''}`}
                style={{
                  backgroundColor:
                    filterFreq === filter.label ? filter.color : '#f0f0f0',
                  color: filterFreq === filter.label ? '#fff' : '#333',
                }}
                onClick={() => setFilterFreq(filter.label)}
              >
                {filter.label}
                <span className="yn-pill-count">{filter.count}</span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="yesno-planning-search">
            <input
              type="text"
              placeholder="Search:"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="yn-search-input"
            />
          </div>

          {/* Table */}
          <div className="yesno-planning-table-wrapper">
            <table className="yesno-planning-table">
              <thead>
                <tr>
                  <th>Dep.</th>
                  <th>Subject</th>
                  <th>KRA</th>
                  <th colSpan="2" className="yn-time-header">
                    Planned
                  </th>
                  <th>Location</th>
                  <th>Type</th>
                  <th>F</th>
                  <th>Day</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredList.length > 0 ? (
                  filteredList.map((item, idx) => (
                    <tr key={idx}>
                      <td className="yn-dep">
                        {(item.department || 'N/A').length > 22
                          ? `${item.department.slice(0, 21)}...`
                          : item.department || 'N/A'}
                      </td>
                      <td className="yn-subject">{item.name}</td>
                      <td className="yn-kra">{item.kra || (item.description ? item.description.slice(0, 15) + '...' : '')}</td>
                      <td className="yn-time-input">
                        {editingPlannedId === item.id ? (
                          <input
                            type="time"
                            value={editingPlannedTimes.from}
                            onChange={(e) =>
                              setEditingPlannedTimes({ ...editingPlannedTimes, from: e.target.value })
                            }
                          />
                        ) : (
                          item.plannedFromTime || '08:20'
                        )}
                      </td>
                      <td className="yn-time-input">
                        {editingPlannedId === item.id ? (
                          <input
                            type="time"
                            value={editingPlannedTimes.to}
                            onChange={(e) =>
                              setEditingPlannedTimes({ ...editingPlannedTimes, to: e.target.value })
                            }
                          />
                        ) : (
                          item.plannedToTime || '10:20'
                        )}
                      </td>
                      <td className="yn-location">{item.location || 'HEAD OFFICE'}</td>
                      <td className="yn-type">{item.type || 'Reg'}</td>
                      <td className="yn-frequency">
                        <span className="yn-freq-badge">
                          {item.frequency ? item.frequency.charAt(0) : 'D'}
                        </span>
                      </td>
                      <td className="yn-day">
                        <input type="text" placeholder="D" defaultValue="D" />
                      </td>
                      <td className="yn-actions">
                        {editingPlannedId === item.id ? (
                          <>
                            <button
                              className="yn-action-save"
                              title="Save"
                              onClick={() => handleSavePlanning(item.id)}
                            >
                              ✓
                            </button>
                            <button
                              className="yn-action-cancel"
                              title="Cancel"
                              onClick={() => {
                                setEditingPlannedId(null);
                                setEditingPlannedTimes({ from: '', to: '' });
                              }}
                            >
                              ✕
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="yn-action-edit"
                              title="Edit Time"
                              onClick={() => {
                                setEditingPlannedId(item.id);
                                setEditingPlannedTimes({
                                  from: item.plannedFromTime || '08:20 AM',
                                  to: item.plannedToTime || '10:20 AM',
                                });
                              }}
                            >
                              ✏️
                            </button>
                            <button className="yn-action-delete" title="Delete">
                              🗑️
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="yn-no-data">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="yesno-planning-pagination">
            Showing 1 to {filteredList.length} of {filteredList.length} entries
          </div>

          {/* Modal */}
          <CreateYesNoModal
            open={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSubmit={handleModalSubmit}
            departments={departments}
          />
        </div>
      ) : (
        /* EXECUTION VIEW */
        <div className="yesno-execution-container">
          {/* Header */}
          <div className="yesno-execution-header">
            <h1 className="yesno-execution-title">
              (Execution) B&M-{user}
            </h1>
            <div className="yesno-exec-controls">
              <div className="yn-exec-toggles">
                <div className="yn-toggle-group">
                  <span className="yn-toggle-label">Dep Hide</span>
                  <input
                    type="checkbox"
                    className="yn-toggle-checkbox"
                    checked={depHide}
                    onChange={(e) => setDepHide(e.target.checked)}
                  />
                </div>
                <div className="yn-toggle-group">
                  <span className="yn-toggle-label">Dep Show</span>
                  <input
                    type="checkbox"
                    className="yn-toggle-checkbox"
                    checked={depShow}
                    onChange={(e) => setDepShow(e.target.checked)}
                  />
                </div>
                <div className="yn-toggle-group">
                  <span className="yn-toggle-label">Loc Hide</span>
                  <input
                    type="checkbox"
                    className="yn-toggle-checkbox"
                    checked={locHide}
                    onChange={(e) => setLocHide(e.target.checked)}
                  />
                </div>
                <div className="yn-toggle-group">
                  <span className="yn-toggle-label">Loc Show</span>
                  <input
                    type="checkbox"
                    className="yn-toggle-checkbox"
                    checked={locShow}
                    onChange={(e) => setLocShow(e.target.checked)}
                  />
                </div>
              </div>
              <button className="yn-exec-import-btn">
                📥 Import Yes/No Request
              </button>
              <button className="yn-exec-share-btn">👤</button>
            </div>
          </div>

          {/* Date Summary */}
          <div className="yn-date-summary">
            <div className="yn-date-info">
              <span className="yn-date">31-10-2025</span>
              <span className="yn-count">(11)</span>
              <span className="yn-planned-hrs">
                | Total Planned Hrs: 7h 55m (approx) |
              </span>
              <span className="yn-actual-hrs">Total Actual Hrs: 0h 0m (approx)</span>
            </div>
          </div>

          {/* Execution Table */}
          <div className="yn-exec-table-wrapper">
            <table className="yn-exec-table">
              <thead>
                <tr>
                  <th>Planned Subject</th>
                  <th>Actual Subject</th>
                  <th>F</th>
                  <th colSpan="2">Planned Time</th>
                  <th colSpan="2">Actual Time</th>
                  <th colSpan="3">Qty</th>
                  <th>Marks</th>
                  <th>Action</th>
                </tr>
                <tr>
                  <th colSpan="3"></th>
                  <th>From time</th>
                  <th>To time</th>
                  <th>From time</th>
                  <th>To time</th>
                  <th>P</th>
                  <th>A</th>
                  <th>Diff</th>
                  <th colSpan="2"></th>
                </tr>
              </thead>
              <tbody>
                {filteredList.length > 0 ? (
                  filteredList.map((item, idx) => (
                    <tr key={idx}>
                      <td className="yn-exec-planned-subject">{item.name}</td>
                      <td className="yn-exec-actual-subject">
                        {editingExecutionId === item.id ? (
                          <input
                            type="text"
                            placeholder="Actual Subject"
                            value={editingExecutionData.actualSubject}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualSubject: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.actualSubject || '--'}</span>
                        )}
                      </td>
                      <td className="yn-exec-frequency">
                        <span className="yn-freq-badge-exec">
                          {item.frequency ? item.frequency.charAt(0) : 'D'}
                        </span>
                      </td>
                      <td className="yn-exec-time-input">
                        <input
                          type="text"
                          placeholder="08:20"
                          defaultValue={item.plannedFromTime ? item.plannedFromTime.split(' ')[0] : '08:20'}
                          disabled
                        />
                      </td>
                      <td className="yn-exec-time-input">
                        <input
                          type="text"
                          placeholder="10:20"
                          defaultValue={item.plannedToTime ? item.plannedToTime.split(' ')[0] : '10:20'}
                          disabled
                        />
                      </td>
                                            <td className="yn-exec-actual-input">
                        {editingExecutionId === item.id ? (
                          <input
                            type="time"
                            value={editingExecutionData.actualFromTime}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualFromTime: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.actualFromTime || '--:--'}</span>
                        )}
                      </td>
                      <td className="yn-exec-actual-input">
                        {editingExecutionId === item.id ? (
                          <input
                            type="time"
                            value={editingExecutionData.actualToTime}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualToTime: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.actualToTime || '--:--'}</span>
                        )}
                      </td>
                      <td className="yn-exec-qty">
                        {editingExecutionId === item.id ? (
                          <input
                            type="number"
                            placeholder="Planned"
                            value={editingExecutionData.plannedQty}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                plannedQty: e.target.value,
                              })
                            }
                          />
                        ) : (
                          item.plannedQty || '-'
                        )}
                      </td>
                      <td className="yn-exec-qty">
                        {editingExecutionId === item.id ? (
                          <input
                            type="number"
                            placeholder="Actual"
                            value={editingExecutionData.actualQty}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                actualQty: e.target.value,
                              })
                            }
                          />
                        ) : (
                          item.actualQty || '-'
                        )}
                      </td>
                      <td className="yn-exec-qty">{item.qtyDifference || '-'}</td>
                      <td className="yn-exec-marks">
                        {editingExecutionId === item.id ? (
                          <input
                            type="text"
                            placeholder="Marks"
                            value={editingExecutionData.marks}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                marks: e.target.value,
                              })
                            }
                          />
                        ) : (
                          item.marks || '-'
                        )}
                      </td>
                      <td className="yn-exec-action">
                        {editingExecutionId === item.id ? (
                          <input
                            type="checkbox"
                            checked={editingExecutionData.yesStatus}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                yesStatus: e.target.checked,
                              })
                            }
                          />
                        ) : (
                          <span>{item.yesStatus ? '✓' : '-'}</span>
                        )}
                      </td>
                      <td className="yn-exec-action">
                        {editingExecutionId === item.id ? (
                          <input
                            type="checkbox"
                            checked={editingExecutionData.noStatus}
                            onChange={(e) =>
                              setEditingExecutionData({
                                ...editingExecutionData,
                                noStatus: e.target.checked,
                              })
                            }
                          />
                        ) : (
                          <span>{item.noStatus ? '✓' : '-'}</span>
                        )}
                      </td>
                      <td className="yn-exec-arrow">
                        {editingExecutionId === item.id ? (
                          <>
                            <button onClick={() => handleSaveExecution(item.id)}>✓</button>
                            <button
                              onClick={() => {
                                setEditingExecutionId(null);
                                setEditingExecutionData({
                                  actualSubject: '',
                                  actualFromTime: '',
                                  actualToTime: '',
                                  plannedQty: '',
                                  actualQty: '',
                                  marks: '',
                                  yesStatus: false,
                                  noStatus: false,
                                });
                              }}
                            >
                              ✕
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingExecutionId(item.id);
                              setEditingExecutionData({
                                actualSubject: item.actualSubject || '',
                                actualFromTime: item.actualFromTime || '',
                                actualToTime: item.actualToTime || '',
                                plannedQty: item.plannedQty || '',
                                actualQty: item.actualQty || '',
                                marks: item.marks || '',
                                yesStatus: item.yesStatus || false,
                                noStatus: item.noStatus || false,
                              });
                            }}
                          >
                            ➜
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="15" className="yn-no-data">
                      No data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Add Actual Subject Button */}
          <div className="yn-exec-actions">
            <button className="yn-add-actual-subject">Add Actual Subject</button>
          </div>

          {/* Last 4 Days Tasks */}
          <div className="yn-last-days-tasks">
            <div className="yn-last-days-header">
              <span className="yn-last-days-title">Last 4 Days' Tasks (45)</span>
              <span className="yn-last-days-note">*showing task of last 4 days only</span>
              <span className="yn-expand-icon">⋮</span>
            </div>
          </div>

          {/* Modal */}
          <CreateYesNoModal
            open={showCreateModal}
            onClose={() => setShowCreateModal(false)}
            onSubmit={handleModalSubmit}
            departments={departments}
          />
        </div>
      )}
    </DashboardLayout>
  );
};

export default YesNo;
