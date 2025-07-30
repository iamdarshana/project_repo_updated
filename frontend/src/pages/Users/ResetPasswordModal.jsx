import React, { useState } from 'react';
import LoadingSpinner from '../../components/LoadingSpinner';

const ResetPasswordModal = ({ userId, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: '',
    requireChangeOnNextLogin: true,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.newPassword || formData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }
    if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await onSubmit({
        password: formData.newPassword,
        requireChangeOnNextLogin: formData.requireChangeOnNextLogin,
      });
    } catch (e) {
      setErrors({ submit: e.response?.data?.message || 'Failed to reset password' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errors.submit && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {errors.submit}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="newPassword" className="form-label">New Password *</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            className={`form-input ${errors.newPassword ? 'border-red-300' : ''}`}
            value={formData.newPassword}
            onChange={handleChange}
            placeholder="Enter new password"
          />
          {errors.newPassword && <p className="mt-1 text-sm text-red-600">{errors.newPassword}</p>}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="form-label">Confirm Password *</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            className={`form-input ${errors.confirmPassword ? 'border-red-300' : ''}`}
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Confirm new password"
          />
          {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
        </div>

        <div className="flex items-center">
          <input
            id="requireChangeOnNextLogin"
            name="requireChangeOnNextLogin"
            type="checkbox"
            className="form-checkbox mr-2"
            checked={formData.requireChangeOnNextLogin}
            onChange={handleChange}
          />
          <label htmlFor="requireChangeOnNextLogin" className="text-sm text-gray-700">Require change on next login</label>
        </div>
      </div>

      <div className="flex justify-end space-x-4 pt-6 border-t">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </button>
        <button type="submit" className="btn-primary flex items-center" disabled={loading}>
          {loading ? (
            <>
              <LoadingSpinner size="sm" />
              <span className="ml-2">Updating...</span>
            </>
          ) : 'Reset Password'}
        </button>
      </div>
    </form>
  );
};

export default ResetPasswordModal;
