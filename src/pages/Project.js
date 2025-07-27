import React ,{useState}from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import AddProjectModal from '../components/AddProjectModel';


const Project = () => { const [showAddModal, setShowAddModal] = useState(false);

  return (
  <DashboardLayout>
    <div style={{ padding: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: 0 }}>Project</h2>
          <div style={{ color: '#666', fontSize: 16 }}>Managing your Project here.</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <button className="taskboard-btn">&#128190; Export Data</button>
          <button className="taskboard-btn" onClick={() => setShowAddModal(true)}>Create New Project</button>
        </div>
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
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Project Name</th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Project Type</th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Department</th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Description</th>
              <th style={{ padding: '12px 8px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e0e0e0' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#666' }}>No data available in table</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: 12, color: '#666', fontSize: 15 }}>
        Showing 0 to 0 of 0 entries
      </div>
      <AddProjectModal open={showAddModal} onClose={() => setShowAddModal(false)} />
    </div>
  </DashboardLayout>
);
};

export default Project; 
