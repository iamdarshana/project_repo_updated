import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../../components/LoadingSpinner';

const InventoryForm = ({ item, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    itemName: '',
    category: 'equipment',
    subCategory: '',
    brand: '',
    model: '',
    serialNumber: '',
    barcode: '',
    quantity: '',
    minThreshold: '5',
    unit: 'pieces',
    purchaseDate: '',
    expiryDate: '',
    cost: '',
    supplier: '',
    location: '',
    condition: 'good',
    status: 'available',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (item) {
      setFormData({
        itemName: item.itemName || '',
        category: item.category || 'equipment',
        subCategory: item.subCategory || '',
        brand: item.brand || '',
        model: item.model || '',
        serialNumber: item.serialNumber || '',
        barcode: item.barcode || '',
        quantity: item.quantity || '',
        minThreshold: item.minThreshold || '5',
        unit: item.unit || 'pieces',
        purchaseDate: item.purchaseDate || '',
        expiryDate: item.expiryDate || '',
        cost: item.cost || '',
        supplier: item.supplier || '',
        location: item.location || '',
        condition: item.condition || 'good',
        status: item.status || 'available',
        notes: item.notes || ''
      });
    }
  }, [item]);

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

    if (!formData.itemName.trim()) {
      newErrors.itemName = 'Item name is required';
    }

    if (!formData.quantity || parseInt(formData.quantity) < 0) {
      newErrors.quantity = 'Valid quantity is required';
    }

    if (!formData.minThreshold || parseInt(formData.minThreshold) < 0) {
      newErrors.minThreshold = 'Valid minimum threshold is required';
    }

    if (formData.cost && parseFloat(formData.cost) < 0) {
      newErrors.cost = 'Cost cannot be negative';
    }

    if (formData.expiryDate && formData.purchaseDate && 
        new Date(formData.expiryDate) <= new Date(formData.purchaseDate)) {
      newErrors.expiryDate = 'Expiry date should be after purchase date';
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
        quantity: parseInt(formData.quantity),
        minThreshold: parseInt(formData.minThreshold),
        cost: formData.cost ? parseFloat(formData.cost) : null,
        purchaseDate: formData.purchaseDate || null,
        expiryDate: formData.expiryDate || null,
        barcode: formData.barcode || null
      };

      await onSubmit(submitData);
    } catch (error) {
      console.error('Error submitting form:', error);
      setErrors({ submit: error.response?.data?.message || 'Failed to save inventory item' });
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
          <label htmlFor="itemName" className="form-label">
            Item Name *
          </label>
          <input
            type="text"
            id="itemName"
            name="itemName"
            value={formData.itemName}
            onChange={handleChange}
            className={`form-input ${errors.itemName ? 'border-red-300' : ''}`}
            placeholder="Enter item name"
          />
          {errors.itemName && (
            <p className="mt-1 text-sm text-red-600">{errors.itemName}</p>
          )}
        </div>

        <div>
          <label htmlFor="category" className="form-label">
            Category *
          </label>
          <select
            id="category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="form-input"
          >
            <option value="equipment">Equipment</option>
            <option value="reagent">Reagent</option>
            <option value="chemical">Chemical</option>
            <option value="consumable">Consumable</option>
            <option value="instrument">Instrument</option>
            <option value="software">Software</option>
          </select>
        </div>

        <div>
          <label htmlFor="subCategory" className="form-label">
            Sub Category
          </label>
          <input
            type="text"
            id="subCategory"
            name="subCategory"
            value={formData.subCategory}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g., Pipettes, Antibodies"
          />
        </div>

        <div>
          <label htmlFor="brand" className="form-label">
            Brand
          </label>
          <input
            type="text"
            id="brand"
            name="brand"
            value={formData.brand}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter brand name"
          />
        </div>

        <div>
          <label htmlFor="model" className="form-label">
            Model
          </label>
          <input
            type="text"
            id="model"
            name="model"
            value={formData.model}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter model number"
          />
        </div>

        <div>
          <label htmlFor="serialNumber" className="form-label">
            Serial Number
          </label>
          <input
            type="text"
            id="serialNumber"
            name="serialNumber"
            value={formData.serialNumber}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter serial number"
          />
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
            placeholder="Item barcode"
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
              placeholder="0"
              min="0"
            />
            <select
              name="unit"
              value={formData.unit}
              onChange={handleChange}
              className="form-input rounded-l-none border-l-0 w-32"
            >
              <option value="pieces">Pieces</option>
              <option value="ml">ml</option>
              <option value="ul">μl</option>
              <option value="mg">mg</option>
              <option value="ug">μg</option>
              <option value="g">g</option>
              <option value="kg">kg</option>
              <option value="units">Units</option>
              <option value="boxes">Boxes</option>
              <option value="bottles">Bottles</option>
              <option value="vials">Vials</option>
            </select>
          </div>
          {errors.quantity && (
            <p className="mt-1 text-sm text-red-600">{errors.quantity}</p>
          )}
        </div>

        <div>
          <label htmlFor="minThreshold" className="form-label">
            Minimum Threshold *
          </label>
          <input
            type="number"
            id="minThreshold"
            name="minThreshold"
            value={formData.minThreshold}
            onChange={handleChange}
            className={`form-input ${errors.minThreshold ? 'border-red-300' : ''}`}
            placeholder="5"
            min="0"
          />
          {errors.minThreshold && (
            <p className="mt-1 text-sm text-red-600">{errors.minThreshold}</p>
          )}
        </div>

        <div>
          <label htmlFor="location" className="form-label">
            Location
          </label>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g., Room 101, Shelf A"
          />
        </div>

        <div>
          <label htmlFor="purchaseDate" className="form-label">
            Purchase Date
          </label>
          <input
            type="date"
            id="purchaseDate"
            name="purchaseDate"
            value={formData.purchaseDate}
            onChange={handleChange}
            className="form-input"
          />
        </div>

        <div>
          <label htmlFor="expiryDate" className="form-label">
            Expiry Date
          </label>
          <input
            type="date"
            id="expiryDate"
            name="expiryDate"
            value={formData.expiryDate}
            onChange={handleChange}
            className={`form-input ${errors.expiryDate ? 'border-red-300' : ''}`}
          />
          {errors.expiryDate && (
            <p className="mt-1 text-sm text-red-600">{errors.expiryDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="cost" className="form-label">
            Cost ($)
          </label>
          <input
            type="number"
            id="cost"
            name="cost"
            value={formData.cost}
            onChange={handleChange}
            className={`form-input ${errors.cost ? 'border-red-300' : ''}`}
            placeholder="0.00"
            step="0.01"
            min="0"
          />
          {errors.cost && (
            <p className="mt-1 text-sm text-red-600">{errors.cost}</p>
          )}
        </div>

        <div>
          <label htmlFor="supplier" className="form-label">
            Supplier
          </label>
          <input
            type="text"
            id="supplier"
            name="supplier"
            value={formData.supplier}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter supplier name"
          />
        </div>

        <div>
          <label htmlFor="condition" className="form-label">
            Condition
          </label>
          <select
            id="condition"
            name="condition"
            value={formData.condition}
            onChange={handleChange}
            className="form-input"
          >
            <option value="new">New</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="poor">Poor</option>
            <option value="damaged">Damaged</option>
          </select>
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
            <option value="maintenance">Maintenance</option>
            <option value="retired">Retired</option>
          </select>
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
          placeholder="Additional notes about the item..."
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
            item ? 'Update Item' : 'Create Item'
          )}
        </button>
      </div>
    </form>
  );
};

export default InventoryForm;
