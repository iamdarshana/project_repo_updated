import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../../components/LoadingSpinner';

const StorageForm = ({ storage, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'freezer',
    location: '',
    temperature: '',
    capacity: '',
    currentOccupancy: '0',
    compartments: '1',
    description: '',
    barcode: '',
    status: 'active',
    lastMaintenanceDate: '',
    nextMaintenanceDate: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (storage) {
      setFormData({
        name: storage.name || '',
        type: storage.type || 'freezer',
        location: storage.location || '',
        temperature: storage.temperature || '',
        capacity: storage.capacity || '',
        currentOccupancy: storage.currentOccupancy || '0',
        compartments: storage.compartments || '1',
        description: storage.description || '',
        barcode: storage.barcode || '',
        status: storage.status || 'active',
        lastMaintenanceDate: storage.lastMaintenanceDate || '',
        nextMaintenanceDate: storage.nextMaintenanceDate || ''
      });
    }
  }, [storage]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Storage name is required';
    }

    if (!formData.location.trim()) {
      newErrors.location = 'Location is required';
    }

    if (!formData.capacity || parseInt(formData.capacity) <= 0) {
      newErrors.capacity = 'Valid capacity is required';
    }

    if (formData.currentOccupancy && parseInt(formData.currentOccupancy) < 0) {
      newErrors.currentOccupancy = 'Current occupancy cannot be negative';
    }

    if (formData.capacity && formData.currentOccupancy && 
        parseInt(formData.currentOccupancy) > parseInt(formData.capacity)) {
      newErrors.currentOccupancy = 'Current occupancy cannot exceed capacity';
    }

    if (!formData.compartments || parseInt(formData.compartments) < 1) {
      newErrors.compartments = 'At least 1 compartment is required';
    }

    if (formData.temperature && (parseFloat(formData.temperature) < -200 || parseFloat(formData.temperature) > 100)) {
      newErrors.temperature = 'Temperature should be between -200°C and 100°C';
    }

    if (formData.nextMaintenanceDate && formData.lastMaintenanceDate && 
        new Date(formData.nextMaintenanceDate) <= new Date(formData.lastMaintenanceDate)) {
      newErrors.nextMaintenanceDate = 'Next maintenance date should be after last maintenance date';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        capacity: parseInt(formData.capacity),
        currentOccupancy: parseInt(formData.currentOccupancy) || 0,
        compartments: parseInt(formData.compartments),
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
        lastMaintenanceDate: formData.lastMaintenanceDate || null,
        nextMaintenanceDate: formData.nextMaintenanceDate || null,
        barcode: formData.barcode || null
      };

      await onSubmit(submitData);
    } catch (error) {
      console.error('Error submitting form:', error);
      setErrors({ submit: error.response?.data?.message || 'Failed to save storage unit' });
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="name" className="form-label">
            Storage Name *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={`form-input ${errors.name ? 'border-red-300' : ''}`}
            placeholder="Enter storage name"
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        <div>
          <label htmlFor="type" className="form-label">
            Storage Type *
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className="form-input"
          >
            <option value="freezer">Freezer</option>
            <option value="refrigerator">Refrigerator</option>
            <option value="room_temperature">Room Temperature</option>
            <option value="incubator">Incubator</option>
            <option value="liquid_nitrogen">Liquid Nitrogen</option>
          </select>
        </div>

        <div>
          <label htmlFor="location" className="form-label">
            Location *
          </label>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            className={`form-input ${errors.location ? 'border-red-300' : ''}`}
            placeholder="e.g., Room 101, Lab A"
          />
          {errors.location && (
            <p className="mt-1 text-sm text-red-600">{errors.location}</p>
          )}
        </div>

        <div>
          <label htmlFor="temperature" className="form-label">
            Temperature (°C)
          </label>
          <input
            type="number"
            id="temperature"
            name="temperature"
            value={formData.temperature}
            onChange={handleChange}
            className={`form-input ${errors.temperature ? 'border-red-300' : ''}`}
            placeholder="e.g., -80"
            step="0.1"
          />
          {errors.temperature && (
            <p className="mt-1 text-sm text-red-600">{errors.temperature}</p>
          )}
        </div>

        <div>
          <label htmlFor="capacity" className="form-label">
            Capacity *
          </label>
          <input
            type="number"
            id="capacity"
            name="capacity"
            value={formData.capacity}
            onChange={handleChange}
            className={`form-input ${errors.capacity ? 'border-red-300' : ''}`}
            placeholder="Number of specimens"
            min="1"
          />
          {errors.capacity && (
            <p className="mt-1 text-sm text-red-600">{errors.capacity}</p>
          )}
        </div>

        <div>
          <label htmlFor="currentOccupancy" className="form-label">
            Current Occupancy
          </label>
          <input
            type="number"
            id="currentOccupancy"
            name="currentOccupancy"
            value={formData.currentOccupancy}
            onChange={handleChange}
            className={`form-input ${errors.currentOccupancy ? 'border-red-300' : ''}`}
            placeholder="Number of specimens currently stored"
            min="0"
          />
          {errors.currentOccupancy && (
            <p className="mt-1 text-sm text-red-600">{errors.currentOccupancy}</p>
          )}
        </div>

        <div>
          <label htmlFor="compartments" className="form-label">
            Compartments *
          </label>
          <input
            type="number"
            id="compartments"
            name="compartments"
            value={formData.compartments}
            onChange={handleChange}
            className={`form-input ${errors.compartments ? 'border-red-300' : ''}`}
            placeholder="Number of compartments"
            min="1"
          />
          {errors.compartments && (
            <p className="mt-1 text-sm text-red-600">{errors.compartments}</p>
          )}
        </div>

        <div>
          <label htmlFor="barcode" className="form-label">
            Barcode
          </label>
          <input
            type="text"
            id="barcode"
            name="barcode"
            value={formData.barcode}
            onChange={handleChange}
            className="form-input"
            placeholder="Storage barcode"
          />
        </div>

        <div>
          <label htmlFor="status" className="form-label">
            Status
          </label>
          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="form-input"
          >
            <option value="active">Active</option>
            <option value="maintenance">Maintenance</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div>
          <label htmlFor="lastMaintenanceDate" className="form-label">
            Last Maintenance Date
          </label>
          <input
            type="date"
            id="lastMaintenanceDate"
            name="lastMaintenanceDate"
            value={formData.lastMaintenanceDate}
            onChange={handleChange}
            className="form-input"
          />
        </div>

        <div>
          <label htmlFor="nextMaintenanceDate" className="form-label">
            Next Maintenance Date
          </label>
          <input
            type="date"
            id="nextMaintenanceDate"
            name="nextMaintenanceDate"
            value={formData.nextMaintenanceDate}
            onChange={handleChange}
            className={`form-input ${errors.nextMaintenanceDate ? 'border-red-300' : ''}`}
          />
          {errors.nextMaintenanceDate && (
            <p className="mt-1 text-sm text-red-600">{errors.nextMaintenanceDate}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="form-label">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows={3}
          className="form-input"
          placeholder="Additional notes about the storage unit..."
        />
      </div>

      <div className="flex justify-end space-x-4 pt-6 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="btn-secondary"
          disabled={loading}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-primary flex items-center"
          disabled={loading}
        >
          {loading ? (
            <>
              <LoadingSpinner size="sm" />
              <span className="ml-2">Saving...</span>
            </>
          ) : (
            storage ? 'Update Storage' : 'Create Storage'
          )}
        </button>
      </div>
    </form>
  );
};

export default StorageForm;
