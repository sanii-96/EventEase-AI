import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { analyticsApi, registrationsApi } from '../services/api.js';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  Calendar,
  Users,
  CheckCircle2,
  Sparkles,
  PlusCircle,
  TrendingUp,
  PieChart as PieIcon,
  Ticket,
  Clock,
  ArrowRight,
  RefreshCw,
  Loader2,
} from 'lucide-react';

export const AdminDashboard = () => {
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState([]);
  const [categories, setCategories] = useState([]);
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [overviewRes, trendsRes, catRes, recentRegRes] = await Promise.all([
        analyticsApi.getOverview(),
        analyticsApi.getTrends(),
        analyticsApi.getCategories(),
        registrationsApi.getAllRegistrations({ limit: 6 }),
      ]);

      if (overviewRes.success) setOverview(overviewRes.data);
      if (trendsRes.success) {
        // Use daily trends if available, else monthly
        const trendData =
          trendsRes.data.dailyTrends && trendsRes.data.dailyTrends.length > 0
            ? trendsRes.data.dailyTrends
            : trendsRes.data.monthlyTrends || [];
        setTrends(trendData);
      }
      if (catRes.success) setCategories(catRes.data || []);
      if (recentRegRes.success) setRecentRegistrations(recentRegRes.registrations || []);
    } catch (err) {
      console.error('Failed to load admin analytics:', err);
      setError(err.message || 'Failed to load dashboard data. Please verify your admin session.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Color palette for category pie chart
  const COLORS = ['#4338ca', '#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];

  if (loading) {
    return (
      <div className="page-container container" style={{ textAlign: 'center', padding: '5rem 0' }}>
        <Loader2 size={36} className="animate-spin" style={{ margin: '0 auto 1rem auto', color: 'var(--color-primary)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Calculating analytics from database...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container container">
        <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--color-danger)', fontWeight: 600, marginBottom: '1rem' }}>
            {error}
          </p>
          <button onClick={loadDashboardData} className="btn btn-primary btn-sm flex items-center gap-1" style={{ margin: '0 auto' }}>
            <RefreshCw size={14} />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container container">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '0.25rem' }}>Administrator Analytics</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
            Real-time platform metrics, registration trends, and participant attendance overview.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/admin/events" className="btn btn-primary flex items-center gap-2">
            <PlusCircle size={18} />
            <span>Manage Events & AI Generator</span>
          </Link>
        </div>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 grid-cols-2 grid-cols-4 gap-6" style={{ marginBottom: '2.5rem' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e0e7ff', color: '#4338ca' }}>
            <Calendar size={24} />
          </div>
          <div>
            <div className="stat-value">{overview?.totalEvents || 0}</div>
            <div className="stat-label">
              Total Events ({overview?.completedEvents || 0} completed)
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="stat-value">{overview?.attendedRegistrations || 0}</div>
            <div className="stat-label">
              Present ({overview?.attendanceRate || 0}% attendance rate)
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-value">{overview?.upcomingEvents || 0}</div>
            <div className="stat-label">Upcoming Events</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fae8ff', color: '#a21caf' }}>
            <Users size={24} />
          </div>
          <div>
            <div className="stat-value">{overview?.activeRegistrations || 0}</div>
            <div className="stat-label">Total Registrations</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 grid-cols-2 gap-8" style={{ marginBottom: '2.5rem' }}>
        {/* Chart 1: Registration Trends */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.125rem' }}>Registration Trends</h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                Activity and attendance progression
              </p>
            </div>
            <TrendingUp size={20} color="var(--color-primary)" />
          </div>

          <div style={{ width: '100%', height: '280px' }}>
            {trends && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="regGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4338ca" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#4338ca" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 6px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="registrations"
                    name="Registrations"
                    stroke="#4338ca"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#regGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.875rem',
                }}
              >
                No trend data yet. As students register, activity curves will appear.
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Event Category Distribution */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.125rem' }}>Category Distribution</h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                Campus events categorized by domain
              </p>
            </div>
            <PieIcon size={20} color="var(--color-secondary)" />
          </div>

          <div style={{ width: '100%', height: '280px' }}>
            {categories && categories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="events"
                    nameKey="name"
                  >
                    {categories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.875rem',
                }}
              >
                No category data available.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Registrations Table */}
      <div className="card" style={{ padding: '1.5rem', marginBottom: '2.5rem' }}>
        <div className="flex items-center justify-between" style={{ marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.125rem' }}>Recent Registrations</h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
              Latest student sign-ups across campus activities
            </p>
          </div>
          <Link to="/admin/registrations" className="btn btn-secondary btn-sm flex items-center gap-1">
            <span>Manage All Participants</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {recentRegistrations.length > 0 ? (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>USN</th>
                  <th>Student Email</th>
                  <th>Event Title</th>
                  <th>Registered At</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentRegistrations.map((reg) => (
                  <tr key={reg._id}>
                    <td style={{ fontWeight: 600 }}>{reg.student?.name || 'Unknown Student'}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                      {reg.student?.usn || reg.usn || '—'}
                    </td>
                    <td>{reg.student?.email || 'N/A'}</td>
                    <td>{reg.event?.title || 'Unknown Event'}</td>
                    <td>{new Date(reg.registeredAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                    <td>
                      {reg.status === 'registered' && <span className="badge badge-info">Registered</span>}
                      {reg.status === 'attended' && <span className="badge badge-success">Present</span>}
                      {reg.status === 'absent' && <span className="badge badge-danger">Absent</span>}
                      {reg.status === 'cancelled' && <span className="badge badge-neutral">Cancelled</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: '2rem 0' }}>
            No registrations logged yet.
          </p>
        )}
      </div>
    </div>
  );
};
