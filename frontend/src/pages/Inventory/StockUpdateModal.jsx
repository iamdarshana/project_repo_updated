import React, { useState } from 'react';
import LoadingSpinner from '../../components/LoadingSpinner';

const StockUpdateModal = ({ item, onUpdate, onClose }) => {
  const [formData, setFormData] = useState({
    quantity: '',
    operation: 'set'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.quantity || parseFloat(formData.quantity) < 0) {
      setError('Please enter a valid quantity');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      await onUpdate({
        quantity: parseFloat(formData.quantity),
        operation: formData.operation
      });
      onClose();
    } catch (error) {
      console.error('Error updating stock:', error);
      setError(error.response?.data?.message || 'Failed to update stock');
    } finally {
      setLoading(false);
    }
  };

  const getNewQuantity = () => {
    if (!formData.quantity) return item.quantity;
    
    const qty = parseFloat(formData.quantity);
    switch (formData.operation) {
      case 'add':
        return item.quantity + qty;
      case 'subtract':
        return Math.max(0, item.quantity - qty);
      default:
        return qty;
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Update Stock</h3>
          <p className="text-sm text-gray-600 mt-1">{item.itemName}</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          
          <div>
            <label className="form-label">Current Stock</label>
            <p className="text-lg font-semibold text-gray-900">
              {item.quantity} {item.unit}
            </p>
          </div>
          
          <div>
            <label htmlFor="operation" className="form-label">
              Operation
            </label>
            <select
              id="operation"
              value={formData.operation}
              onChange={(e) => setFormData(prev => ({ ...prev, operation: e.target.value }))}
              className="form-input"
            >
              <option value="set">Set to</option>
              <option value="add">Add</option>
              <option value="subtract">Subtract</option>
            </select>
          </div>
          
          <div>
            <label htmlFor="quantity" className="form-label">
              Quantity
            </label>
            <div className="flex">
              <input
                type="number"
                id="quantity"
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))}
                className="form-input rounded-r-none"
                placeholder="Enter quantity"
                step="0.01"
                min="0"
                required
              />
              <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500">
                {item.unit}
              </span>
            </div>
          </div>
          
          {formData.quantity && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-700">
                New stock will be: <span className="font-semibold">{getNewQuantity()} {item.unit}</span>
              </p>
              {getNewQuantity() <= item.minThreshold && (
                <p className="text-sm text-red-600 mt-1">
                  ⚠️ This will result in low stock (below {item.minThreshold} {item.unit})
                </p>
              )}
            </div>
          )}
          
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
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
                  <span className="ml-2">Updating...</span>
                </>
              ) : (
                'Update Stock'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StockUpdateModal;
