import React, { useState, useEffect } from 'react';
import './CreateYesNoModal.css';
import getApiUrl from '../utils/api';

const initialForm = {
  name: '',
  type: '',
  location: '',
  department: '',
  kra: '',
  description: '',
  budgetQty: '',
  frequency: '',
  file: null,
};

export default function CreateYesNoModal({ open, onClose, onSubmit, departments = [] }) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setForm(initialForm);
      setErrors({});
    }
  }, [open]);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setForm((prevForm) => ({
      ...prevForm,
      [name]: files ? files[0] : value,
    }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Yes/No Name is required';
    if (!form.type.trim()) newErrors.type = 'Yes/No Type is required';
    if (!form.location.trim()) newErrors.location = 'Location is required';
    if (!form.department.trim()) newErrors.department = 'Department is required';
    if (!form.frequency.trim()) newErrors.frequency = 'Frequency is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        location: form.location,
        department: form.department,
        kra: form.kra.trim() || null,
        description: form.description.trim() || null,
        budgetQty: form.budgetQty ? Number(form.budgetQty) : null,
        frequency: form.frequency,
      };

      const response = await fetch(getApiUrl('api/yesno/create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to create Yes/No');
      }

      if (onSubmit) onSubmit(data?.data);

      setForm(initialForm);
      setErrors({});
      onClose();
    } catch (error) {
      console.error('Error creating Yes/No:', error);
      setErrors({ submit: error.message });
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="create-yesno-overlay" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="create-yesno-modal" onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="create-yesno-header">
          <div className="create-yesno-title-section">
            <h2 className="create-yesno-title">Add Yes/No</h2>
            <p className="create-yesno-subtitle">Add the required details for the new Yes/No</p>
          </div>
          <button className="create-yesno-close" onClick={onClose} type="button">
            ✕
          </button>
        </div>

        {/* Modal Form */}
        <form className="create-yesno-form" onSubmit={handleSubmit}>
          {errors.submit && (
            <div className="create-yesno-error-banner">{errors.submit}</div>
          )}

          {/* Yes/No Name - Full Width */}
          <div className="create-yesno-form-group">
            <label className="create-yesno-label">
              Yes/No Name <span className="req">*</span>
            </label>
            <input
              type="text"
              name="name"
              placeholder="Add Yes/No Name"
              value={form.name}
              onChange={handleChange}
              className={`create-yesno-input ${errors.name ? 'error' : ''}`}
            />
            {errors.name && <div className="create-yesno-error-text">{errors.name}</div>}
          </div>

          {/* Row 1: Type, Location, Department */}
          <div className="create-yesno-grid-3">
            <div className="create-yesno-form-group">
              <label className="create-yesno-label">
                Yes/No Type <span className="req">*</span>
              </label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className={`create-yesno-input ${errors.type ? 'error' : ''}`}
              >
                <option value="">Select Yes/No</option>
                <option value="Type1">Type 1</option>
                <option value="Type2">Type 2</option>
              </select>
              {errors.type && <div className="create-yesno-error-text">{errors.type}</div>}
            </div>

            <div className="create-yesno-form-group">
              <label className="create-yesno-label">
                Location <span className="req">*</span>
              </label>
              <select
                name="location"
                value={form.location}
                onChange={handleChange}
                className={`create-yesno-input ${errors.location ? 'error' : ''}`}
              >
                <option value="">Select Location</option>
                <option value="HEAD OFFICE">HEAD OFFICE</option>
              </select>
              {errors.location && <div className="create-yesno-error-text">{errors.location}</div>}
            </div>

            <div className="create-yesno-form-group">
              <label className="create-yesno-label">
                Department <span className="req">*</span>
              </label>
              <select
                name="department"
                value={form.department}
                onChange={handleChange}
                className={`create-yesno-input ${errors.department ? 'error' : ''}`}
              >
                <option value="">Select Dep.</option>
                {departments.map((dept) => (
                  <option key={dept.id || dept.name} value={dept.name || dept.id}>
                    {dept.name || dept.label}
                  </option>
                ))}
              </select>
              {errors.department && <div className="create-yesno-error-text">{errors.department}</div>}
            </div>
          </div>

          {/* Add KRA - Full Width */}
          <div className="create-yesno-form-group">
            <label className="create-yesno-label">Add KRA</label>
            <input
              type="text"
              name="kra"
              placeholder="Add KRA"
              value={form.kra}
              onChange={handleChange}
              className="create-yesno-input"
            />
          </div>

          {/* Description - Full Width */}
          <div className="create-yesno-form-group">
            <label className="create-yesno-label">Description</label>
            <textarea
              name="description"
              placeholder="Add Description"
              value={form.description}
              onChange={handleChange}
              className="create-yesno-textarea"
              rows="3"
            />
          </div>

          {/* Row 2: Budgeted Quantity, Frequency */}
          <div className="create-yesno-grid-2">
            <div className="create-yesno-form-group">
              <label className="create-yesno-label">Budgeted Quantity</label>
              <input
                type="text"
                name="budgetQty"
                placeholder="Add Budgeted Quantity"
                value={form.budgetQty}
                onChange={handleChange}
                className="create-yesno-input"
              />
            </div>

            <div className="create-yesno-form-group">
              <label className="create-yesno-label">
                Frequency <span className="req">*</span>
              </label>
              <select
                name="frequency"
                value={form.frequency}
                onChange={handleChange}
                className={`create-yesno-input ${errors.frequency ? 'error' : ''}`}
              >
                <option value="">Select Frequency</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
                <option value="Yearly">Yearly</option>
              </select>
              {errors.frequency && <div className="create-yesno-error-text">{errors.frequency}</div>}
            </div>
          </div>

          {/* Choose File - Full Width */}
          <div className="create-yesno-form-group">
            <label className="create-yesno-label">Choose File</label>
            <input
              type="file"
              name="file"
              onChange={handleChange}
              className="create-yesno-file-input"
            />
          </div>

          {/* Form Actions */}
          <div className="create-yesno-actions">
            <button
              type="submit"
              className="create-yesno-btn-submit"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


