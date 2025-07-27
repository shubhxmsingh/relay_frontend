import React, { useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';

const columns = [
  'Employee Name',
  'Task Name',
  'Ageing',
  'Assigned By',
  'Status',
  'View Details',
];

const Summarize = () => {
  const [search, setSearch] = useState('');
  // No data for now, so table is empty
  const filteredData = [];

  return (
    <DashboardLayout>
      <div style={{ padding: 32 }}>
        <h3 style={{ marginBottom: 18 }}>Your Team</h3>
        <div style={{ overflowX: 'auto', background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
            <label style={{ fontWeight: 500, fontSize: 16, display: 'flex', alignItems: 'center' }}>
              Search:
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ marginLeft: 8, padding: '6px 10px', borderRadius: 4, border: '1px solid #ccc', fontSize: 15 }}
              />
              <button style={{ background: '#000', border: 'none', borderRadius: '12px', width: 42, height: 37, padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', marginLeft: 6, transition: 'background 0.18s' }} onMouseOver={e => e.currentTarget.style.background = '#27272a'} onMouseOut={e => e.currentTarget.style.background = '#000'}>
                <img src={require('../assets/magnifier.png')} alt="Search" style={{ width: 17, height: 17, filter: 'invert(1)' }} />
              </button>
            </label>
          </div>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, minWidth: 900, fontSize: 16 }}>
            <thead>
              <tr>
                {columns.map(col => (
                  <th key={col} style={{ background: '#f5f5f5', fontWeight: 600, padding: '12px 8px', border: '1px solid #e0e0e0', textAlign: 'left', position: 'relative' }}>
                    {col}
                    {col !== 'View Details' && (
                      <span style={{ marginLeft: 8, fontSize: 14, color: '#888', cursor: 'pointer' }}>&#x25BC;</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} style={{ textAlign: 'center', padding: '32px 0', color: '#444' }}>
                    No data available in table
                  </td>
                </tr>
              ) : (
                filteredData.map((row, idx) => (
                  <tr key={idx}>
                    {columns.map(col => (
                      <td key={col} style={{ padding: '10px 8px', border: '1px solid #e0e0e0' }}>{row[col]}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div style={{ marginTop: 16, color: '#444', fontSize: 15 }}>
            Showing 0 to 0 of 0 entries
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Summarize; 