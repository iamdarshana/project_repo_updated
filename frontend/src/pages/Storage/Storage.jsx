import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { storageAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  ArchiveBoxIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  FunnelIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import StorageForm from './StorageForm';
import StorageView from './StorageView';

const Storage = () => {
  const location = useLocation();
  const [storageUnits, setStorageUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    location: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [selectedStorage, setSelectedStorage] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [stats, setStats] = useState(null);

  const { hasAnyRole } = useAuth();

  useEffect(() => {
    fetchStorageUnits();
    fetchStats();
  }, [pagination.page, searchTerm, filters]);

  // Handle quick action from dashboard
  useEffect(() => {
    if (location.state?.action === 'add-storage' && hasAnyRole(['admin', 'labworker'])) {
      setShowForm(true);
      // Clear the state to prevent reopening on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location, hasAnyRole]);

  const fetchStorageUnits = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        ...filters
      };

      const response = await storageAPI.getStorages(params);
      setStorageUnits(response.data.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.totalPages
      }));
      setError(null);
    } catch (error) {
      console.error('Error fetching storage units:', error);
      setError('Failed to load storage units');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await storageAPI.getStorageStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching storage stats:', error);
    }
  };

  const handleCreate = () => {
    setSelectedStorage(null);
    setShowForm(true);
  };

  const handleEdit = (storage) => {
    setSelectedStorage(storage);
    setShowForm(true);
  };

  const handleView = async (storage) => {
    try {
      const response = await storageAPI.getStorage(storage.id);
      setSelectedStorage(response.data.data);
      setShowView(true);
    } catch (error) {
      console.error('Error fetching storage details:', error);
      alert('Failed to load storage details');
    }
  };

  const handleDelete = async (storage) => {
    if (!window.confirm(`Are you sure you want to delete storage unit "${storage.name}"?`)) {
      return;
    }

    try {
      await storageAPI.deleteStorage(storage.id);
      await fetchStorageUnits();
      await fetchStats();
    } catch (error) {
      console.error('Error deleting storage:', error);
      const message = error.response?.data?.message || 'Failed to delete storage unit';
      alert(message);
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (selectedStorage) {
        await storageAPI.updateStorage(selectedStorage.id, formData);
      } else {
        await storageAPI.createStorage(formData);
      }
      setShowForm(false);
      await fetchStorageUnits();
      await fetchStats();
    } catch (error) {
      console.error('Error saving storage:', error);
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
      type: '',
      status: '',
      location: ''
    });
    setSearchTerm('');
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      active: 'badge-success',
      maintenance: 'badge-warning',
      inactive: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getUtilizationColor = (current, capacity) => {
    const percentage = capacity > 0 ? (current / capacity) * 100 : 0;
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-orange-600';
    if (percentage >= 50) return 'text-yellow-600';
    return 'text-green-600';
  };

  if (loading && storageUnits.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading storage units..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <ArchiveBoxIcon className="h-8 w-8 text-primary-600 mr-3" />
            Storage Management
          </h1>
          <p className="text-gray-600 mt-1">Manage storage units and locations</p>
        </div>
        
        {hasAnyRole(['admin', 'labworker']) && (
          <button
            onClick={handleCreate}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Storage Unit
          </button>
        )}
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ArchiveBoxIcon className="h-8 w-8 text-primary-600" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Units</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.total}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 font-bold">%</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Utilization</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.capacityUtilization.percentage}%</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-bold">C</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Total Capacity</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.capacityUtilization.total}</dd>
                </dl>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-orange-100 rounded-full flex items-center justify-center">
                  <span className="text-orange-600 font-bold">U</span>
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">Used Space</dt>
                  <dd className="text-lg font-medium text-gray-900">{stats.capacityUtilization.used}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search storage units..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary flex items-center"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
            </button>
            
            {(filters.type || filters.status || filters.location || searchTerm) && (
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
                <label className="form-label">Type</label>
                <select
                  value={filters.type}
                  onChange={(e) => handleFilterChange('type', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Types</option>
                  <option value="freezer">Freezer</option>
                  <option value="refrigerator">Refrigerator</option>
                  <option value="room_temperature">Room Temperature</option>
                  <option value="incubator">Incubator</option>
                  <option value="liquid_nitrogen">Liquid Nitrogen</option>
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
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">Location</label>
                <input
                  type="text"
                  placeholder="Filter by location..."
                  value={filters.location}
                  onChange={(e) => handleFilterChange('location', e.target.value)}
                  className="form-input"
                />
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

      {/* Storage Units Table */}
      <div className="card p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="table-header">Name</th>
                <th className="table-header">Type</th>
                <th className="table-header">Location</th>
                <th className="table-header">Capacity</th>
                <th className="table-header">Utilization</th>
                <th className="table-header">Temperature</th>
                <th className="table-header">Status</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {storageUnits.map((storage) => {
                const utilizationPercentage = storage.capacity > 0 
                  ? Math.round((storage.currentOccupancy / storage.capacity) * 100) 
                  : 0;
                
                return (
                  <tr key={storage.id} className="hover:bg-gray-50">
                    <td className="table-cell font-medium text-gray-900">
                      <div className="flex items-center">
                        {storage.nextMaintenanceDate && 
                         new Date(storage.nextMaintenanceDate) < new Date() && (
                          <ExclamationTriangleIcon className="h-4 w-4 text-red-500 mr-2" title="Maintenance overdue" />
                        )}
                        {storage.name}
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="capitalize">{storage.type.replace('_', ' ')}</span>
                    </td>
                    <td className="table-cell">{storage.location}</td>
                    <td className="table-cell">
                      {storage.currentOccupancy} / {storage.capacity}
                    </td>
                    <td className="table-cell">
                      <span className={`font-medium ${getUtilizationColor(storage.currentOccupancy, storage.capacity)}`}>
                        {utilizationPercentage}%
                      </span>
                    </td>
                    <td className="table-cell">
                      {storage.temperature ? `${storage.temperature}°C` : 'N/A'}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getStatusBadge(storage.status)}`}>
                        {storage.status}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleView(storage)}
                          className="text-blue-600 hover:text-blue-900"
                          title="View"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        
                        {hasAnyRole(['admin', 'labworker']) && (
                          <button
                            onClick={() => handleEdit(storage)}
                            className="text-green-600 hover:text-green-900"
                            title="Edit"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </button>
                        )}
                        
                        {hasAnyRole(['admin', 'labworker']) && (
                          <button
                            onClick={() => handleDelete(storage)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {storageUnits.length === 0 && !loading && (
          <div className="text-center py-12">
            <ArchiveBoxIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No storage units found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || Object.values(filters).some(f => f) 
                ? 'Try adjusting your search or filters'
                : 'Get started by adding your first storage unit'
              }
            </p>
            {hasAnyRole(['admin', 'labworker']) && (
              <button onClick={handleCreate} className="btn-primary">
                Add Storage Unit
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
          title={selectedStorage ? 'Edit Storage Unit' : 'Add New Storage Unit'}
        >
          <StorageForm
            storage={selectedStorage}
            onSubmit={handleFormSubmit}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {showView && selectedStorage && (
        <Modal
          isOpen={showView}
          onClose={() => setShowView(false)}
          title="Storage Unit Details"
        >
          <StorageView
            storage={selectedStorage}
            onClose={() => setShowView(false)}
            onEdit={() => {
              setShowView(false);
              handleEdit(selectedStorage);
            }}
          />
        </Modal>
      )}
    </div>
  );
};

export default Storage;
