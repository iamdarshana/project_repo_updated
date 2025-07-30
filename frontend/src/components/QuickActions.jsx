import React from 'react';
import { 
  PlusIcon, 
  CubeIcon, 
  ArchiveBoxIcon,
  BeakerIcon,
  FolderPlusIcon 
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const QuickActions = ({ className = '' }) => {
  const { hasAnyRole } = useAuth();
  const navigate = useNavigate();

  const quickActions = [
    {
      id: 'add-inventory',
      label: 'Add Inventory Item',
      icon: CubeIcon,
      color: 'primary',
      path: '/inventory',
      action: 'add-inventory',
      description: 'Add lab equipment, reagents, or chemicals'
    },
    {
      id: 'add-storage',
      label: 'Add Storage Unit',
      icon: ArchiveBoxIcon,
      color: 'secondary',
      path: '/storage',
      action: 'add-storage',
      description: 'Create new storage location'
    },
    {
      id: 'add-specimen',
      label: 'Add Specimen',
      icon: BeakerIcon,
      color: 'accent',
      path: '/specimens',
      action: 'add-specimen',
      description: 'Register new biological specimen'
    },
    {
      id: 'add-project',
      label: 'Create Project',
      icon: FolderPlusIcon,
      color: 'rose',
      path: '/projects',
      action: 'add-project',
      description: 'Start new research project'
    }
  ];

  const handleQuickAction = (actionItem) => {
    navigate(actionItem.path, { state: { action: actionItem.action } });
  };

  const getColorClasses = (color) => {
    const colorMap = {
      primary: 'bg-primary-100 text-primary-700 hover:bg-primary-200 border-primary-200',
      secondary: 'bg-secondary-100 text-secondary-700 hover:bg-secondary-200 border-secondary-200',
      accent: 'bg-accent-100 text-accent-700 hover:bg-accent-200 border-accent-200',
      rose: 'bg-rose-100 text-rose-700 hover:bg-rose-200 border-rose-200'
    };
    return colorMap[color] || colorMap.primary;
  };

  if (!hasAnyRole(['admin', 'labworker'])) {
    return null;
  }

  return (
    <div className={`quick-actions ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
        <PlusIcon className="h-5 w-5 text-gray-400" />
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={() => handleQuickAction(action)}
              className={`quick-action-card p-4 rounded-xl border-2 transition-all duration-200 hover:scale-105 hover:shadow-soft text-left ${getColorClasses(action.color)}`}
            >
              <div className="flex items-center mb-3">
                <Icon className="h-6 w-6 mr-3" />
                <span className="font-medium text-sm">{action.label}</span>
              </div>
              <p className="text-xs opacity-80">{action.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActions;
