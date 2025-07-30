import React, { useState, useEffect } from 'react';
import { specimensAPI, projectsAPI } from '../../services/api';
import { MagnifyingGlassIcon, BeakerIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/LoadingSpinner';

const SpecimenAssignmentModal = ({ project, onClose, onAssign }) => {
  const [specimens, setSpecimens] = useState([]);
  const [selectedSpecimen, setSelectedSpecimen] = useState(null);
  const [assignmentData, setAssignmentData] = useState({
    usageType: 'primary',
    quantityUsed: '',
    notes: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAvailableSpecimens();
  }, [searchTerm]);

  const fetchAvailableSpecimens = async () => {
    try {
      setLoading(true);
      const params = {
        status: 'available',
        search: searchTerm,
        limit: 50
      };
      
      const response = await specimensAPI.getSpecimens(params);
      setSpecimens(response.data.data);
    } catch (error) {
      console.error('Error fetching specimens:', error);
      setError('Failed to load specimens');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignment = async () => {
    if (!selectedSpecimen) {
      setError('Please select a specimen');
      return;
    }

    try {
      setLoading(true);
      // Build sanitized payload
      const payload = {
        usageType: assignmentData.usageType || 'primary',
      };

      // Quantity: optional but must be a positive number and not exceed available quantity
      if (assignmentData.quantityUsed !== '' && assignmentData.quantityUsed !== null && assignmentData.quantityUsed !== undefined) {
        const qty = Number(assignmentData.quantityUsed);
        if (Number.isNaN(qty) || qty < 0) {
          throw new Error('Please enter a valid non-negative quantity');
        }
        if (selectedSpecimen?.quantity != null && qty > Number(selectedSpecimen.quantity)) {
          throw new Error('Quantity to use cannot exceed available quantity');
        }
        payload.quantityUsed = qty;
      }

      const notes = (assignmentData.notes || '').trim();
      if (notes) payload.notes = notes;

      await projectsAPI.assignSpecimen(
        project.id,
        selectedSpecimen.id,
        payload
      );
      
      onAssign();
      onClose();
    } catch (error) {
      console.error('Error assigning specimen:', error);
      const apiMsg = error.response?.data?.message || error.response?.data?.error;
      setError(apiMsg || error.message || 'Failed to assign specimen');
    } finally {
      setLoading(false);
    }
  };

  // Exclude specimens already associated with the project; handle undefined safely
  const assignedIds = new Set((project?.specimens || []).map(s => s.id));
  const filteredSpecimens = specimens.filter(specimen => !assignedIds.has(specimen.id));

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Assign Specimen to Project</h3>
          <p className="text-sm text-gray-600 mt-1">{project.title}</p>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}
          
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search available specimens..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="form-input pl-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Specimen Selection */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-3">Available Specimens</h4>
              
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <LoadingSpinner size="md" text="Loading specimens..." />
                </div>
              ) : filteredSpecimens.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BeakerIcon className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>No available specimens found</p>
                  {searchTerm && (
                    <p className="text-sm">Try adjusting your search terms</p>
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {filteredSpecimens.map((specimen) => (
                    <div
                      key={specimen.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedSpecimen?.id === specimen.id
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => setSelectedSpecimen(specimen)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">{specimen.specimenId}</p>
                          <p className="text-sm text-gray-600 capitalize">{specimen.type}</p>
                          <p className="text-sm text-gray-500">
                            {specimen.quantity} {specimen.unit}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">
                            {specimen.quality}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(specimen.collectionDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assignment Details */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-3">Assignment Details</h4>
              
              {selectedSpecimen ? (
                <div className="space-y-4">
                  {/* Selected Specimen Info */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <h5 className="font-medium text-blue-900">Selected Specimen</h5>
                    <p className="text-blue-800">{selectedSpecimen.specimenId}</p>
                    <p className="text-sm text-blue-600">
                      {selectedSpecimen.type} • {selectedSpecimen.quantity} {selectedSpecimen.unit}
                    </p>
                  </div>

                  {/* Usage Type */}
                  <div>
                    <label className="form-label">Usage Type</label>
                    <select
                      value={assignmentData.usageType}
                      onChange={(e) => setAssignmentData(prev => ({ ...prev, usageType: e.target.value }))}
                      className="form-input"
                    >
                      <option value="primary">Primary Analysis</option>
                      <option value="secondary">Secondary Analysis</option>
                      <option value="control">Control</option>
                      <option value="reference">Reference</option>
                      <option value="backup">Backup</option>
                    </select>
                  </div>

                  {/* Quantity Used */}
                  <div>
                    <label className="form-label">
                      Quantity to Use (Optional)
                    </label>
                    <div className="flex">
                      <input
                        type="number"
                        value={assignmentData.quantityUsed}
                        onChange={(e) => setAssignmentData(prev => ({ ...prev, quantityUsed: e.target.value }))}
                        className="form-input rounded-r-none"
                        placeholder="Amount"
                        step="0.01"
                        min="0"
                        max={selectedSpecimen.quantity}
                      />
                      <span className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500">
                        {selectedSpecimen.unit}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Available: {selectedSpecimen.quantity} {selectedSpecimen.unit}
                    </p>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="form-label">Notes</label>
                    <textarea
                      value={assignmentData.notes}
                      onChange={(e) => setAssignmentData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={3}
                      className="form-input"
                      placeholder="Additional notes about the assignment..."
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <BeakerIcon className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                  <p>Select a specimen to configure assignment details</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleAssignment}
            className="btn-primary flex items-center"
            disabled={loading || !selectedSpecimen}
          >
            {loading ? (
              <>
                <LoadingSpinner size="sm" />
                <span className="ml-2">Assigning...</span>
              </>
            ) : (
              'Assign Specimen'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SpecimenAssignmentModal;
