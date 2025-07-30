import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardAPI } from '../../services/api';
import {
  BeakerIcon,
  ArchiveBoxIcon,
  FolderIcon,
  CubeIcon,
  UsersIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import LoadingSpinner from '../../components/LoadingSpinner';
import QuickActions from '../../components/QuickActions';
import InventoryStorageOverview from '../../components/InventoryStorageOverview';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [quickStats, setQuickStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardResponse, quickResponse] = await Promise.all([
        dashboardAPI.getDashboardStats(),
        dashboardAPI.getQuickStats()
      ]);
      
      setDashboardData(dashboardResponse.data.data);
      setQuickStats(quickResponse.data.data);
      setError(null);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <ExclamationTriangleIcon className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Dashboard</h3>
        <p className="text-gray-600 mb-4">{error}</p>
        <button onClick={fetchDashboardData} className="btn-primary">
          Try Again
        </button>
      </div>
    );
  }

  const overviewCards = [
    {
      name: 'Total Specimens',
      value: dashboardData?.overview?.totalSpecimens || 0,
      icon: BeakerIcon,
      color: 'from-primary-500 to-primary-600',
      change: '+12%'
    },
    {
      name: 'Active Projects',
      value: quickStats?.activeProjects || 0,
      icon: FolderIcon,
      color: 'from-secondary-500 to-secondary-600',
      change: '+8%'
    },
    {
      name: 'Storage Units',
      value: dashboardData?.overview?.totalStorages || 0,
      icon: ArchiveBoxIcon,
      color: 'from-emerald-500 to-emerald-600',
      change: '+3%'
    },
    {
      name: 'Inventory Items',
      value: dashboardData?.overview?.totalInventory || 0,
      icon: CubeIcon,
      color: 'from-amber-500 to-amber-600',
      change: '+15%'
    },
    {
      name: 'Total Users',
      value: dashboardData?.overview?.totalUsers || 0,
      icon: UsersIcon,
      color: 'from-purple-500 to-purple-600',
      change: '+5%'
    },
    {
      name: 'Low Stock Items',
      value: quickStats?.criticalStock || 0,
      icon: ExclamationTriangleIcon,
      color: 'from-red-500 to-red-600',
      change: '-2%'
    }
  ];

  // Prepare chart data
  const specimenTypeData = dashboardData?.specimens?.byType ? 
    Object.entries(dashboardData.specimens.byType).map(([type, count]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      value: count
    })) : [];

  const projectStatusData = dashboardData?.projects?.byStatus ?
    Object.entries(dashboardData.projects.byStatus).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count
    })) : [];

  const monthlyTrendsData = dashboardData?.trends || [];

  const COLORS = ['#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome back, {user?.firstName}! 👋
            </h1>
            <p className="text-gray-600 mt-1">
              Here's what's happening in your lab today.
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Last updated</p>
            <p className="text-sm font-medium text-gray-900">
              {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {overviewCards.map((card) => (
          <div
            key={card.name}
            className="stat-card group"
          >
            <div className="flex items-center justify-between">
              <div className={`p-3 rounded-lg bg-gradient-to-r ${card.color} shadow-soft`}>
                <card.icon className="h-6 w-6 text-white" />
              </div>
              <span className="text-sm font-medium text-emerald-600">
                {card.change}
              </span>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-bold text-gray-900">{card.value}</h3>
              <p className="text-sm text-gray-600">{card.name}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Specimen Types Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Specimens by Type
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={specimenTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {specimenTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Project Status Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Projects by Status
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectStatusData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#ec4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Trends */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Monthly Activity Trends
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyTrendsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area
                type="monotone"
                dataKey="specimens"
                stackId="1"
                stroke="#ec4899"
                fill="#ec4899"
                fillOpacity={0.6}
                name="Specimens"
              />
              <Area
                type="monotone"
                dataKey="projects"
                stackId="1"
                stroke="#06b6d4"
                fill="#06b6d4"
                fillOpacity={0.6}
                name="Projects"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Inventory & Storage Overview */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Inventory & Storage Management</h2>
          <p className="text-sm text-gray-600">Real-time overview of your lab resources</p>
        </div>
        <InventoryStorageOverview />
      </div>

      {/* Storage Utilization */}
      {dashboardData?.storage && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Storage Utilization
            </h3>
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary-600">
                  {dashboardData.storage.utilization.percentage}%
                </div>
                <div className="text-sm text-gray-600">Overall Usage</div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-primary-500 to-primary-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${dashboardData.storage.utilization.percentage}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Used: {dashboardData.storage.utilization.used}</span>
                <span>Total: {dashboardData.storage.utilization.total}</span>
              </div>
            </div>
          </div>

          <div className="card lg:col-span-2">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Recent Activity
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-primary-50 rounded-lg">
                <div className="flex items-center">
                  <BeakerIcon className="h-5 w-5 text-primary-600 mr-3" />
                  <span className="text-sm text-gray-700">
                    {dashboardData?.recentActivity?.specimens || 0} new specimens added this week
                  </span>
                </div>
                <span className="text-xs text-primary-600 font-medium">This Week</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-secondary-50 rounded-lg">
                <div className="flex items-center">
                  <FolderIcon className="h-5 w-5 text-secondary-600 mr-3" />
                  <span className="text-sm text-gray-700">
                    {dashboardData?.recentActivity?.projects || 0} new projects started this week
                  </span>
                </div>
                <span className="text-xs text-secondary-600 font-medium">This Week</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
