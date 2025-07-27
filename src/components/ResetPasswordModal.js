import React, { useState } from 'react';

const ResetPasswordModal = ({ show, email, onClose }) => {
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/verify-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.toString().trim(), newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('Password reset successful! You can now log in.');
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setMessage(data.message || 'Error resetting password.');
      }
    } catch (err) {
      setMessage('Server error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content forgot-centered-modal" style={{ padding: 0 }}>
        <div style={{
          background: 'linear-gradient(135deg, #6c757d 0%, #868e96 100%)',
          padding: '32px 32px 24px 32px',
          color: 'white',
          textAlign: 'center',
          position: 'relative'
        }}>
          <h2 className="forgot-title">Reset Password</h2>
        </div>
        <div style={{ padding: '32px', background: '#fafbfc' }}>
        <form onSubmit={handleSubmit} className="forgot-form">
          <input
            type="text"
            placeholder="Enter OTP"
            value={otp}
            onChange={e => setOtp(e.target.value)}
            required
            className="forgot-input"
            autoComplete="one-time-code"
          />
          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            required
            className="forgot-input"
            autoComplete="new-password"
          />
          <button type="submit" className="forgot-btn-primary" style={{ background: '#6c757d', color: '#fff', border: '1.5px solid #6c757d' }} disabled={loading}>
            {loading ? 'Resetting...' : 'Reset Password'}
          </button>
          <button type="button" className="forgot-btn-secondary" onClick={onClose} style={{ background: '#fff', color: '#6c757d', border: '1.5px solid #6c757d' }}>
            Cancel
          </button>
        </form>
        {message && <div className="forgot-feedback">{message}</div>}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordModal; 