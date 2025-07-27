import React, { useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import AddGroupModal from '../components/AddGroupModal';

const Groups = () => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [groups, setGroups] = useState([]);

  const handleAddGroup = (group) => {
    setGroups(prev => [...prev, group]);
  };

  return (
    <DashboardLayout modalOpen={showAddModal}>
      <AddGroupModal open={showAddModal} onClose={() => setShowAddModal(false)} onAddGroup={handleAddGroup} />
      <div style={{ padding: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: 0 }}>Groups</h2>
            <div style={{ color: '#666', fontSize: 16 }}>Managing your Groups here.</div>
          </div>
          <button
            className="taskboard-btn"
            onClick={() => setShowAddModal(true)}
          >
            Create New Group
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <label style={{ fontWeight: 500, fontSize: 16, display: 'flex', alignItems: 'center' }}>
            Search:
            <input type="text" style={{ marginLeft: 8, padding: '6px 10px', borderRadius: 4, border: '1px solid #ccc', fontSize: 15 }} />
            <button style={{ background: '#000', border: 'none', borderRadius: '12px', width: 42, height: 37, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', marginLeft: 6, transition: 'background 0.18s' }} onMouseOver={e => e.currentTarget.style.background = '#27272a'} onMouseOut={e => e.currentTarget.style.background = '#000'}>
              <img src={require('../assets/magnifier.png')} alt="Search" style={{ width: 17, height: 17, filter: 'invert(1)' }} />
            </button>
          </label>
        </div>
        <div style={{ border: '1px solid #e0e0e0', borderRadius: 6, overflow: 'hidden', background: '#fafafa' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff' }}>
            <thead style={{ background: '#f5f5f5' }}>
              <tr>
                <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Group Name</th>
                <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Description</th>
                <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Members</th>
                <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {groups.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 32, color: '#666' }}>No data available in table</td>
                </tr>
              ) : (
                groups.map((group, idx) => (
                  <tr key={idx}>
                    <td style={{ padding: '10px 8px' }}>{group.groupName}</td>
                    <td style={{ padding: '10px 8px' }}>{group.description}</td>
                    <td style={{ padding: '10px 8px' }}>{group.members.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')}</td>
                    <td style={{ padding: '10px 8px' }}>-</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 12, color: '#666', fontSize: 15 }}>
          {groups.length === 0
            ? 'Showing 0 to 0 of 0 entries'
            : `Showing 1 to ${groups.length} of ${groups.length} entries`}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Groups; 