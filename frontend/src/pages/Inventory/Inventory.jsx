import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { inventoryAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  CubeIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  FunnelIcon,
  ExclamationTriangleIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import InventoryForm from './InventoryForm';
import InventoryView from './InventoryView';
import StockUpdateModal from './StockUpdateModal';

const Inventory = () => {
  const location = useLocation();
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    condition: '',
    lowStock: false
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [selectedItem, setSelectedItem] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showStockUpdate, setShowStockUpdate] = useState(false);
  const [stats, setStats] = useState(null);
  const [lowStockItems, setLowStockItems] = useState([]);

  const { hasAnyRole } = useAuth();

  useEffect(() => {
    fetchInventoryItems();
    fetchStats();
    fetchLowStockItems();
  }, [pagination.page, searchTerm, filters]);

  // Handle quick action from dashboard
  useEffect(() => {
    if (location.state?.action === 'add-inventory' && hasAnyRole(['admin', 'labworker'])) {
      setShowForm(true);
      // Clear the state to prevent reopening on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location, hasAnyRole]);

  const fetchInventoryItems = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        lowStock: filters.lowStock,
        ...filters
      };

      const response = await inventoryAPI.getInventoryItems(params);
      setInventoryItems(response.data.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.totalPages
      }));
      setError(null);
    } catch (error) {
      console.error('Error fetching inventory items:', error);
      setError('Failed to load inventory items');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await inventoryAPI.getInventoryStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching inventory stats:', error);
    }
  };

  const fetchLowStockItems = async () => {
    try {
      const response = await inventoryAPI.getLowStockItems();
      setLowStockItems(response.data.data);
    } catch (error) {
      console.error('Error fetching low stock items:', error);
    }
  };

  const handleCreate = () => {
    setSelectedItem(null);
    setShowForm(true);
  };

  const handleEdit = (item) => {
    setSelectedItem(item);
    setShowForm(true);
  };

  const handleView = async (item) => {
    try {
      const response = await inventoryAPI.getInventoryItem(item.id);
      setSelectedItem(response.data.data);
      setShowView(true);
    } catch (error) {
      console.error('Error fetching item details:', error);
      alert('Failed to load item details');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Are you sure you want to delete "${item.itemName}"?`)) {
      return;
    }

    try {
      await inventoryAPI.deleteInventoryItem(item.id);
      await fetchInventoryItems();
      await fetchStats();
      await fetchLowStockItems();
    } catch (error) {
      console.error('Error deleting item:', error);
      const message = error.response?.data?.message || 'Failed to delete item';
      alert(message);
    }
  };

  const handleStockUpdate = (item) => {
    setSelectedItem(item);
    setShowStockUpdate(true);
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (selectedItem) {
        await inventoryAPI.updateInventoryItem(selectedItem.id, formData);
      } else {
        await inventoryAPI.createInventoryItem(formData);
      }
      setShowForm(false);
      await fetchInventoryItems();
      await fetchStats();
      await fetchLowStockItems();
    } catch (error) {
      console.error('Error saving item:', error);
      throw error;
    }
  };

  const handleStockUpdateSubmit = async (updateData) => {
    try {
      await inventoryAPI.updateStock(selectedItem.id, updateData);
      await fetchInventoryItems();
      await fetchStats();
      await fetchLowStockItems();
    } catch (error) {
      throw error;
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      category: '',
      status: '',
      condition: '',
      lowStock: false
    });
    setSearchTerm('');
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      available: 'badge-success',
      in_use: 'badge-info',
      maintenance: 'badge-warning',
      retired: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getConditionBadge = (condition) => {
    const conditionClasses = {
      new: 'badge-success',
      good: 'badge-info',
      fair: 'badge-warning',
      poor: 'badge-error',
      damaged: 'badge-error'
    };
    return conditionClasses[condition] || 'badge-info';
  };

  const isLowStock = (item) => item.quantity <= item.minThreshold;
  const isExpired = (item) => item.expiryDate && new Date(item.expiryDate) < new Date();
  const isExpiringSoon = (item) => item.expiryDate && 
    new Date(item.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  if (loading && inventoryItems.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading inventory..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <CubeIcon className="h-8 w-8 text-primary-600 mr-3" />
            Inventory Management
          </h1>
          <p className="text-gray-600 mt-1">Manage lab equipment, reagents, and chemicals</p>
        </div>
        
        {hasAnyRole(['admin', 'labworker']) && (
          <button
            onClick={handleCreate}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Item
          </button>
        )}
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CubeIcon className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Items</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.total}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ExclamationTriangleIcon className="h-8 w-8 text-red-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Low Stock</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.lowStock}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 font-bold">A</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Available</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.byStatus?.available || 0}
                  </dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-bold">U</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">In Use</dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {stats.byStatus?.in_use || 0}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center mb-2">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-600 mr-2" />
            <h3 className="text-sm font-medium text-red-800">
              Low Stock Alert ({lowStockItems.length} items)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {lowStockItems.slice(0, 6).map((item) => (
              <div key={item.id} className="text-sm text-red-700">
                {item.itemName}: {item.quantity} {item.unit} (min: {item.minThreshold})
              </div>
            ))}
          </div>
          {lowStockItems.length > 6 && (
            <p className="text-sm text-red-600 mt-2">
              ...and {lowStockItems.length - 6} more items
            </p>
          )}
        </div>
      )}

      {/* Search and Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search inventory items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => handleFilterChange('lowStock', !filters.lowStock)}
              className={`btn-secondary flex items-center ${filters.lowStock ? 'bg-red-100 text-red-700' : ''}`}
            >
              <ExclamationTriangleIcon className="h-5 w-5 mr-2" />
              Low Stock
            </button>
            
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
            </button>
            
            {(filters.category || filters.status || filters.condition || filters.lowStock || searchTerm) && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="form-label">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Categories</option>
                  <option value="equipment">Equipment</option>
                  <option value="reagent">Reagent</option>
                  <option value="chemical">Chemical</option>
                  <option value="consumable">Consumable</option>
                  <option value="instrument">Instrument</option>
                  <option value="software">Software</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Statuses</option>
                  <option value="available">Available</option>
                  <option value="in_use">In Use</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">Condition</label>
                <select
                  value={filters.condition}
                  onChange={(e) => handleFilterChange('condition', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Conditions</option>
                  <option value="new">New</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                  <option value="damaged">Damaged</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Inventory Table */}
      <div className="card p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="table-header">Item Name</th>
                <th className="table-header">Category</th>
                <th className="table-header">Stock</th>
                <th className="table-header">Location</th>
                <th className="table-header">Condition</th>
                <th className="table-header">Status</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {inventoryItems.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="table-cell font-medium text-gray-900">
                    <div className="flex items-center">
                      {(isLowStock(item) || isExpired(item) || isExpiringSoon(item)) && (
                        <ExclamationTriangleIcon 
                          className={`h-4 w-4 mr-2 ${
                            isExpired(item) ? 'text-red-500' : 
                            isLowStock(item) || isExpiringSoon(item) ? 'text-orange-500' : ''
                          }`} 
                          title={
                            isExpired(item) ? 'Expired' :
                            isLowStock(item) ? 'Low stock' :
                            isExpiringSoon(item) ? 'Expires soon' : ''
                          }
                        />
                      )}
                      {item.itemName}
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className="capitalize">{item.category}</span>
                  </td>
                  <td className="table-cell">
                    <span className={isLowStock(item) ? 'text-red-600 font-medium' : ''}>
                      {item.quantity} {item.unit}
                    </span>
                    {isLowStock(item) && (
                      <div className="text-xs text-red-600">
                        Min: {item.minThreshold}
                      </div>
                    )}
                  </td>
                  <td className="table-cell">{item.location || 'N/A'}</td>
                  <td className="table-cell">
                    <span className={`badge ${getConditionBadge(item.condition)}`}>
                      {item.condition}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${getStatusBadge(item.status)}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleView(item)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      
                      {hasAnyRole(['admin', 'labworker']) && (
                        <>
                          <button
                            onClick={() => handleStockUpdate(item)}
                            className="text-purple-600 hover:text-purple-900"
                            title="Update Stock"
                          >
                            <Cog6ToothIcon className="h-4 w-4" />
                          </button>
                          
                          <button
                            onClick={() => handleEdit(item)}
                            className="text-green-600 hover:text-green-900"
                            title="Edit"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                          
                          <button
                            onClick={() => handleDelete(item)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {inventoryItems.length === 0 && !loading && (
          <div className="text-center py-12">
            <CubeIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No inventory items found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || Object.values(filters).some(f => f) 
                ? 'Try adjusting your search or filters'
                : 'Get started by adding your first inventory item'
              }
            </p>
            {hasAnyRole(['admin', 'labworker']) && (
              <button onClick={handleCreate} className="btn-primary">
                Add Item
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} results
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.totalPages}
              className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <Modal
          isOpen={showForm}
          onClose={() => setShowForm(false)}
          title={selectedItem ? 'Edit Inventory Item' : 'Add New Inventory Item'}
        >
          <InventoryForm
            item={selectedItem}
            onSubmit={handleFormSubmit}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {showView && selectedItem && (
        <Modal
          isOpen={showView}
          onClose={() => setShowView(false)}
          title="Inventory Item Details"
        >
          <InventoryView
            item={selectedItem}
            onClose={() => setShowView(false)}
            onEdit={() => {
              setShowView(false);
              handleEdit(selectedItem);
            }}
          />
        </Modal>
      )}

      {showStockUpdate && selectedItem && (
        <StockUpdateModal
          item={selectedItem}
          onUpdate={handleStockUpdateSubmit}
          onClose={() => setShowStockUpdate(false)}
        />
      )}
    </div>
  );
};

export default Inventory;
