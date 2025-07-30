import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../../components/LoadingSpinner';
import StorageSelector from '../../components/StorageSelector';

const SpecimenForm = ({ specimen, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    specimenId: '',
    type: 'blood',
    subType: '',
    quantity: '',
    unit: 'ml',
    collectionDate: '',
    collectionTime: '',
    donorId: '',
    quality: 'good',
    temperature: '',
    ph: '',
    notes: '',
    status: 'available',
    storageId: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (specimen) {
      setFormData({
        specimenId: specimen.specimenId || '',
        type: specimen.type || 'blood',
        subType: specimen.subType || '',
        quantity: specimen.quantity || '',
        unit: specimen.unit || 'ml',
        collectionDate: specimen.collectionDate || '',
        collectionTime: specimen.collectionTime || '',
        donorId: specimen.donorId || '',
        quality: specimen.quality || 'good',
        temperature: specimen.temperature || '',
        ph: specimen.ph || '',
        notes: specimen.notes || '',
        status: specimen.status || 'available',
        storageId: specimen.storageId || ''
      });
    }
  }, [specimen]);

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

    if (!formData.specimenId.trim()) {
      newErrors.specimenId = 'Specimen ID is required';
    }

    if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
      newErrors.quantity = 'Valid quantity is required';
    }

    if (!formData.collectionDate) {
      newErrors.collectionDate = 'Collection date is required';
    }

    if (formData.temperature && (parseFloat(formData.temperature) < -200 || parseFloat(formData.temperature) > 100)) {
      newErrors.temperature = 'Temperature should be between -200°C and 100°C';
    }

    if (formData.ph && (parseFloat(formData.ph) < 0 || parseFloat(formData.ph) > 14)) {
      newErrors.ph = 'pH should be between 0 and 14';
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
        quantity: parseFloat(formData.quantity),
        temperature: formData.temperature ? parseFloat(formData.temperature) : null,
        ph: formData.ph ? parseFloat(formData.ph) : null,
        storageId: formData.storageId || null
      };

      await onSubmit(submitData);
    } catch (error) {
      console.error('Error submitting form:', error);
      setErrors({ submit: error.response?.data?.message || 'Failed to save specimen' });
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
          <label htmlFor="specimenId" className="form-label">
            Specimen ID *
          </label>
          <input
            type="text"
            id="specimenId"
            name="specimenId"
            value={formData.specimenId}
            onChange={handleChange}
            className={`form-input ${errors.specimenId ? 'border-red-300' : ''}`}
            placeholder="Enter specimen ID"
          />
          {errors.specimenId && (
            <p className="mt-1 text-sm text-red-600">{errors.specimenId}</p>
          )}
        </div>

        <div>
          <label htmlFor="type" className="form-label">
            Type *
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className="form-input"
          >
            <option value="blood">Blood</option>
            <option value="tissue">Tissue</option>
            <option value="urine">Urine</option>
            <option value="saliva">Saliva</option>
            <option value="dna">DNA</option>
            <option value="rna">RNA</option>
            <option value="serum">Serum</option>
            <option value="plasma">Plasma</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label htmlFor="subType" className="form-label">
            Sub Type
          </label>
          <input
            type="text"
            id="subType"
            name="subType"
            value={formData.subType}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g., Whole blood, EDTA"
          />
        </div>

        <div>
          <label htmlFor="quantity" className="form-label">
            Quantity *
          </label>
          <div className="flex">
            <input
              type="number"
              id="quantity"
              name="quantity"
              value={formData.quantity}
              onChange={handleChange}
              className={`form-input rounded-r-none ${errors.quantity ? 'border-red-300' : ''}`}
              placeholder="0.0"
              step="0.01"
              min="0"
            />
            <select
              name="unit"
              value={formData.unit}
              onChange={handleChange}
              className="form-input rounded-l-none border-l-0 w-20"
            >
              <option value="ml">ml</option>
              <option value="ul">μl</option>
              <option value="mg">mg</option>
              <option value="ug">μg</option>
              <option value="g">g</option>
              <option value="vials">vials</option>
              <option value="tubes">tubes</option>
            </select>
          </div>
          {errors.quantity && (
            <p className="mt-1 text-sm text-red-600">{errors.quantity}</p>
          )}
        </div>

        <div>
          <label htmlFor="collectionDate" className="form-label">
            Collection Date *
          </label>
          <input
            type="date"
            id="collectionDate"
            name="collectionDate"
            value={formData.collectionDate}
            onChange={handleChange}
            className={`form-input ${errors.collectionDate ? 'border-red-300' : ''}`}
          />
          {errors.collectionDate && (
            <p className="mt-1 text-sm text-red-600">{errors.collectionDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="collectionTime" className="form-label">
            Collection Time
          </label>
          <input
            type="time"
            id="collectionTime"
            name="collectionTime"
            value={formData.collectionTime}
            onChange={handleChange}
            className="form-input"
          />
        </div>

        <div>
          <label htmlFor="donorId" className="form-label">
            Donor ID
          </label>
          <input
            type="text"
            id="donorId"
            name="donorId"
            value={formData.donorId}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter donor ID"
          />
        </div>

        <div>
          <label htmlFor="quality" className="form-label">
            Quality
          </label>
          <select
            id="quality"
            name="quality"
            value={formData.quality}
            onChange={handleChange}
            className="form-input"
          >
            <option value="excellent">Excellent</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="poor">Poor</option>
          </select>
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
          <label htmlFor="ph" className="form-label">
            pH
          </label>
          <input
            type="number"
            id="ph"
            name="ph"
            value={formData.ph}
            onChange={handleChange}
            className={`form-input ${errors.ph ? 'border-red-300' : ''}`}
            placeholder="e.g., 7.4"
            step="0.1"
            min="0"
            max="14"
          />
          {errors.ph && (
            <p className="mt-1 text-sm text-red-600">{errors.ph}</p>
          )}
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
            <option value="available">Available</option>
            <option value="in_use">In Use</option>
            <option value="depleted">Depleted</option>
            <option value="contaminated">Contaminated</option>
          </select>
        </div>

        <div>
          <label htmlFor="storageId" className="form-label">
            Storage Location
          </label>
          <StorageSelector
            value={formData.storageId}
            onChange={(value) => setFormData(prev => ({ ...prev, storageId: value }))}
            showCapacity={true}
            filterActive={true}
          />
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="form-label">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          rows={3}
          className="form-input"
          placeholder="Additional notes about the specimen..."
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
            specimen ? 'Update Specimen' : 'Create Specimen'
          )}
        </button>
      </div>
    </form>
  );
};

export default SpecimenForm;
