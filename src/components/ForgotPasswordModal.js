import React, { useState } from 'react';
import vmartLogo from '../assets/vmart-logo.png';

const ForgotPasswordModal = ({ show, onClose, onEmailSubmitted }) => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('We’ve sent a one-time code to your email. Please check your inbox!');
        setTimeout(() => {
          onEmailSubmitted(email);
        }, 1200);
      } else {
        setMessage(data.message || 'Error sending OTP.');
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
          <img src={vmartLogo} alt="V Mart Logo" className="forgot-logo" />
          <h2 className="forgot-title">Forgot Password?</h2>
          <p className="forgot-subtext">Enter your email address to reset your password.</p>
        </div>
        <div style={{ padding: '32px', background: '#fafbfc' }}>
        <form onSubmit={handleSubmit} className="forgot-form">
          <label htmlFor="forgot-email" className="forgot-label">Email Address</label>
          <input
            id="forgot-email"
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            className="forgot-input"
            autoComplete="username"
          />
          <button type="submit" className="forgot-btn-primary" style={{ background: '#6c757d', color: '#fff', border: '1.5px solid #6c757d' }} disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <button type="button" className="forgot-btn-secondary" onClick={onClose} style={{ background: '#fff', color: '#6c757d', border: '1.5px solid #6c757d' }}>
            Back to Login
          </button>
        </form>
        {message && <div className="forgot-feedback">{message}</div>}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal; 