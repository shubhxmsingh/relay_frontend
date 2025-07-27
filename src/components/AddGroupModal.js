import React, { useState, useRef, useEffect } from 'react';
import { gsap } from 'gsap';

const memberOptions = [
  { value: 'alice', label: 'Alice' },
  { value: 'bob', label: 'Bob' },
  { value: 'charlie', label: 'Charlie' },
];

const AddGroupModal = ({ open, onClose, onAddGroup }) => {
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState([]);
  const modalRef = useRef(null);

  useEffect(() => {
    if (open && modalRef.current) {
      gsap.fromTo(
        modalRef.current,
        { y: 100, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }
      );
    }
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!groupName || !description || members.length === 0) return;
    onAddGroup({ groupName, description, members });
    setGroupName('');
    setDescription('');
    setMembers([]);
    onClose();
  };

  if (!open) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div ref={modalRef} style={{ background: '#fff', borderRadius: 24, width: 480, maxWidth: '95vw', padding: 0, boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.05)', position: 'relative', overflow: 'hidden' }}>
        <button onClick={onClose} style={{ 
          position: 'absolute', 
          top: 20, 
          right: 20, 
          background: 'rgba(255, 255, 255, 0.9)', 
          border: 'none', 
          fontSize: 20, 
          cursor: 'pointer', 
          color: '#374151',
          transition: 'all 0.2s ease',
          borderRadius: '50%',
          width: 36,
          height: 36,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
          backdropFilter: 'blur(10px)',
          zIndex: 10
        }}
        onMouseOver={e => {
          e.currentTarget.style.color = '#6c757d';
          e.currentTarget.style.background = 'rgba(255, 255, 255, 1)';
          e.currentTarget.style.transform = 'scale(1.1)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
        }}
        onMouseOut={e => {
          e.currentTarget.style.color = '#374151';
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.9)';
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.15)';
        }}
        >×</button>
        <div style={{
          background: 'linear-gradient(135deg, #6c757d 0%, #868e96 100%)',
          padding: '32px 32px 24px 32px',
          color: 'white',
          textAlign: 'center',
          position: 'relative'
        }}>
          <h2 style={{ textAlign: 'center', margin: 0, fontWeight: 700, fontSize: '1.5rem', letterSpacing: '0.02em', textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>Add Group</h2>
          <div style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.9)', marginBottom: 0, marginTop: 8, fontSize: '0.9rem', fontWeight: 400 }}>
            Add the required details for Creating New Group
          </div>
        </div>
        <div style={{ padding: '32px', background: '#fafbfc' }}>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontWeight: 500 }}>Group Name <span style={{ color: 'red' }}>*</span></label>
            <input
              type="text"
              value={groupName}
              onChange={e => setGroupName(e.target.value)}
              placeholder="Add Group Name"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 6, border: '1px solid #ccc', marginTop: 6, fontSize: 16 }}
              required
            />
          </div>
          <div style={{ marginBottom: 18 }}>
            <label style={{ fontWeight: 500 }}>Description <span style={{ color: 'red' }}>*</span></label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add Description"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 6, border: '1px solid #ccc', marginTop: 6, fontSize: 16, minHeight: 80 }}
              required
            />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ fontWeight: 500 }}>Add Members <span style={{ color: 'red' }}>*</span></label>
            <select
              multiple
              value={members}
              onChange={e => setMembers(Array.from(e.target.selectedOptions, option => option.value))}
              style={{ width: '100%', padding: '10px 12px', borderRadius: 6, border: '1px solid #ccc', marginTop: 6, fontSize: 16 }}
              required
            >
              <option value="" disabled>Select options...</option>
              {memberOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <button type="submit" style={{ width: '100%', background: '#5b7fff', color: '#fff', border: 'none', borderRadius: 6, padding: '12px 0', fontWeight: 600, fontSize: 16, cursor: 'pointer' }}>
            Add Group
          </button>
        </form>
        </div>
      </div>
    </div>
  );
};

export default AddGroupModal; 