import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../../components/LoadingSpinner';

const ProjectForm = ({ project, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    projectCode: '',
    principalInvestigator: '',
    department: '',
    startDate: '',
    endDate: '',
    status: 'planning',
    priority: 'medium',
    budget: '',
    funding: '',
    tags: []
  });
  const [tagInput, setTagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (project) {
      setFormData({
        title: project.title || '',
        description: project.description || '',
        projectCode: project.projectCode || '',
        principalInvestigator: project.principalInvestigator || '',
        department: project.department || '',
        startDate: project.startDate || '',
        endDate: project.endDate || '',
        status: project.status || 'planning',
        priority: project.priority || 'medium',
        budget: project.budget || '',
        funding: project.funding || '',
        tags: Array.isArray(project.tags) ? project.tags : []
      });
    }
  }, [project]);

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

  const handleAddTag = (e) => {
    e.preventDefault();
    if (tagInput.trim() && Array.isArray(formData.tags) && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Project title is required';
    } else if (formData.title.length < 3 || formData.title.length > 200) {
      newErrors.title = 'Title must be between 3 and 200 characters';
    }

    if (!formData.projectCode.trim()) {
      newErrors.projectCode = 'Project code is required';
    }

    if (!formData.principalInvestigator.trim()) {
      newErrors.principalInvestigator = 'Principal investigator is required';
    }

    if (!formData.startDate) {
      newErrors.startDate = 'Start date is required';
    }

    if (formData.endDate && formData.startDate && 
        new Date(formData.endDate) <= new Date(formData.startDate)) {
      newErrors.endDate = 'End date must be after start date';
    }

    if (formData.budget && parseFloat(formData.budget) < 0) {
      newErrors.budget = 'Budget cannot be negative';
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
        budget: formData.budget ? parseFloat(formData.budget) : null,
        endDate: formData.endDate || null
      };

      await onSubmit(submitData);
    } catch (error) {
      console.error('Error submitting form:', error);
      setErrors({ submit: error.response?.data?.message || 'Failed to save project' });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      planning: 'text-blue-600',
      active: 'text-green-600',
      completed: 'text-gray-600',
      suspended: 'text-orange-600',
      cancelled: 'text-red-600'
    };
    return colors[status] || 'text-gray-600';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      low: 'text-green-600',
      medium: 'text-blue-600',
      high: 'text-orange-600',
      urgent: 'text-red-600'
    };
    return colors[priority] || 'text-gray-600';
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errors.submit && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {errors.submit}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label htmlFor="title" className="form-label">
            Project Title *
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className={`form-input ${errors.title ? 'border-red-300' : ''}`}
            placeholder="Enter project title"
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600">{errors.title}</p>
          )}
        </div>

        <div>
          <label htmlFor="projectCode" className="form-label">
            Project Code *
          </label>
          <input
            type="text"
            id="projectCode"
            name="projectCode"
            value={formData.projectCode}
            onChange={handleChange}
            className={`form-input ${errors.projectCode ? 'border-red-300' : ''}`}
            placeholder="e.g., PROJ-2024-001"
          />
          {errors.projectCode && (
            <p className="mt-1 text-sm text-red-600">{errors.projectCode}</p>
          )}
        </div>

        <div>
          <label htmlFor="principalInvestigator" className="form-label">
            Principal Investigator *
          </label>
          <input
            type="text"
            id="principalInvestigator"
            name="principalInvestigator"
            value={formData.principalInvestigator}
            onChange={handleChange}
            className={`form-input ${errors.principalInvestigator ? 'border-red-300' : ''}`}
            placeholder="Enter principal investigator name"
          />
          {errors.principalInvestigator && (
            <p className="mt-1 text-sm text-red-600">{errors.principalInvestigator}</p>
          )}
        </div>

        <div>
          <label htmlFor="department" className="form-label">
            Department
          </label>
          <input
            type="text"
            id="department"
            name="department"
            value={formData.department}
            onChange={handleChange}
            className="form-input"
            placeholder="Enter department"
          />
        </div>

        <div>
          <label htmlFor="funding" className="form-label">
            Funding Source
          </label>
          <input
            type="text"
            id="funding"
            name="funding"
            value={formData.funding}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g., NIH, NSF, Internal"
          />
        </div>

        <div>
          <label htmlFor="startDate" className="form-label">
            Start Date *
          </label>
          <input
            type="date"
            id="startDate"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            className={`form-input ${errors.startDate ? 'border-red-300' : ''}`}
          />
          {errors.startDate && (
            <p className="mt-1 text-sm text-red-600">{errors.startDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="endDate" className="form-label">
            End Date
          </label>
          <input
            type="date"
            id="endDate"
            name="endDate"
            value={formData.endDate}
            onChange={handleChange}
            className={`form-input ${errors.endDate ? 'border-red-300' : ''}`}
          />
          {errors.endDate && (
            <p className="mt-1 text-sm text-red-600">{errors.endDate}</p>
          )}
        </div>

        <div>
          <label htmlFor="budget" className="form-label">
            Budget ($)
          </label>
          <input
            type="number"
            id="budget"
            name="budget"
            value={formData.budget}
            onChange={handleChange}
            className={`form-input ${errors.budget ? 'border-red-300' : ''}`}
            placeholder="0.00"
            step="0.01"
            min="0"
          />
          {errors.budget && (
            <p className="mt-1 text-sm text-red-600">{errors.budget}</p>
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
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="suspended">Suspended</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <p className={`text-sm mt-1 ${getStatusColor(formData.status)}`}>
            Status: {formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
          </p>
        </div>

        <div>
          <label htmlFor="priority" className="form-label">
            Priority
          </label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleChange}
            className="form-input"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <p className={`text-sm mt-1 ${getPriorityColor(formData.priority)}`}>
            Priority: {formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1)}
          </p>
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
          rows={4}
          className="form-input"
          placeholder="Enter project description..."
        />
      </div>

      {/* Tags Section */}
      <div>
        <label className="form-label">
          Tags
        </label>
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              className="form-input flex-1"
              placeholder="Add a tag..."
              onKeyPress={(e) => e.key === 'Enter' && handleAddTag(e)}
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="btn-secondary"
              disabled={!tagInput.trim()}
            >
              Add Tag
            </button>
          </div>
          
          {formData.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="ml-2 text-primary-600 hover:text-primary-900"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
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
            project ? 'Update Project' : 'Create Project'
          )}
        </button>
      </div>
    </form>
  );
};

export default ProjectForm;
