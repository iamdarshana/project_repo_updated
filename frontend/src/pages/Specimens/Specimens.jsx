import React, { useState, useEffect } from 'react';
import { specimensAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  BeakerIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  FunnelIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import SpecimenForm from './SpecimenForm';
import SpecimenView from './SpecimenView';

const Specimens = () => {
  const [specimens, setSpecimens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    quality: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [selectedSpecimen, setSelectedSpecimen] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showView, setShowView] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const { hasAnyRole } = useAuth();

  useEffect(() => {
    fetchSpecimens();
  }, [pagination.page, searchTerm, filters]);

  const fetchSpecimens = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
        ...filters
      };

      const response = await specimensAPI.getSpecimens(params);
      setSpecimens(response.data.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.totalPages
      }));
      setError(null);
    } catch (error) {
      console.error('Error fetching specimens:', error);
      setError('Failed to load specimens');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedSpecimen(null);
    setShowForm(true);
  };

  const handleEdit = (specimen) => {
    setSelectedSpecimen(specimen);
    setShowForm(true);
  };

  const handleView = (specimen) => {
    setSelectedSpecimen(specimen);
    setShowView(true);
  };

  const handleDelete = async (specimen) => {
    if (!window.confirm(`Are you sure you want to delete specimen ${specimen.specimenId}?`)) {
      return;
    }

    try {
      await specimensAPI.deleteSpecimen(specimen.id);
      await fetchSpecimens();
    } catch (error) {
      console.error('Error deleting specimen:', error);
      alert('Failed to delete specimen');
    }
  };

  const handleFormSubmit = async (formData) => {
    try {
      if (selectedSpecimen) {
        await specimensAPI.updateSpecimen(selectedSpecimen.id, formData);
      } else {
        await specimensAPI.createSpecimen(formData);
      }
      setShowForm(false);
      await fetchSpecimens();
    } catch (error) {
      console.error('Error saving specimen:', error);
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
      quality: ''
    });
    setSearchTerm('');
  };

  const getStatusBadge = (status) => {
    const statusClasses = {
      available: 'badge-success',
      in_use: 'badge-info',
      depleted: 'badge-warning',
      contaminated: 'badge-error'
    };
    return statusClasses[status] || 'badge-info';
  };

  const getQualityBadge = (quality) => {
    const qualityClasses = {
      excellent: 'badge-success',
      good: 'badge-info',
      fair: 'badge-warning',
      poor: 'badge-error'
    };
    return qualityClasses[quality] || 'badge-info';
  };

  if (loading && specimens.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading specimens..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <BeakerIcon className="h-8 w-8 text-primary-600 mr-3" />
            Specimens
          </h1>
          <p className="text-gray-600 mt-1">Manage your biological specimens</p>
        </div>
        
        {hasAnyRole(['admin', 'labworker', 'researcher']) && (
          <button
            onClick={handleCreate}
            className="btn-primary flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Specimen
          </button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search specimens..."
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
            
            {(filters.type || filters.status || filters.quality || searchTerm) && (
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
                <label className="form-label">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Statuses</option>
                  <option value="available">Available</option>
                  <option value="in_use">In Use</option>
                  <option value="depleted">Depleted</option>
                  <option value="contaminated">Contaminated</option>
                </select>
              </div>
              
              <div>
                <label className="form-label">Quality</label>
                <select
                  value={filters.quality}
                  onChange={(e) => handleFilterChange('quality', e.target.value)}
                  className="form-input"
                >
                  <option value="">All Qualities</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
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

      {/* Specimens Table */}
      <div className="card p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="table-header">Specimen ID</th>
                <th className="table-header">Type</th>
                <th className="table-header">Quantity</th>
                <th className="table-header">Quality</th>
                <th className="table-header">Status</th>
                <th className="table-header">Collection Date</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {specimens.map((specimen) => (
                <tr key={specimen.id} className="hover:bg-gray-50">
                  <td className="table-cell font-medium text-gray-900">
                    {specimen.specimenId}
                  </td>
                  <td className="table-cell">
                    <span className="capitalize">{specimen.type}</span>
                  </td>
                  <td className="table-cell">
                    {specimen.quantity} {specimen.unit}
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${getQualityBadge(specimen.quality)}`}>
                      {specimen.quality}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={`badge ${getStatusBadge(specimen.status)}`}>
                      {specimen.status}
                    </span>
                  </td>
                  <td className="table-cell">
                    {new Date(specimen.collectionDate).toLocaleDateString()}
                  </td>
                  <td className="table-cell">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleView(specimen)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      
                      {hasAnyRole(['admin', 'labworker', 'researcher']) && (
                        <button
                          onClick={() => handleEdit(specimen)}
                          className="text-green-600 hover:text-green-900"
                          title="Edit"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                      )}
                      
                      {hasAnyRole(['admin', 'labworker']) && (
                        <button
                          onClick={() => handleDelete(specimen)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {specimens.length === 0 && !loading && (
          <div className="text-center py-12">
            <BeakerIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No specimens found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || Object.values(filters).some(f => f) 
                ? 'Try adjusting your search or filters'
                : 'Get started by adding your first specimen'
              }
            </p>
            {hasAnyRole(['admin', 'labworker', 'researcher']) && (
              <button onClick={handleCreate} className="btn-primary">
                Add Specimen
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
          title={selectedSpecimen ? 'Edit Specimen' : 'Add New Specimen'}
        >
          <SpecimenForm
            specimen={selectedSpecimen}
            onSubmit={handleFormSubmit}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {showView && selectedSpecimen && (
        <Modal
          isOpen={showView}
          onClose={() => setShowView(false)}
          title="Specimen Details"
        >
          <SpecimenView
            specimen={selectedSpecimen}
            onClose={() => setShowView(false)}
            onEdit={() => {
              setShowView(false);
              handleEdit(selectedSpecimen);
            }}
          />
        </Modal>
      )}
    </div>
  );
};

export default Specimens;
