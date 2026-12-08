import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { registrationsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { CertificateModal } from '../components/CertificateModal.jsx';
import { TableSkeleton } from '../components/LoadingSkeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import {
  Ticket,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Award,
  Hash,
} from 'lucide-react';

export const StudentDashboard = () => {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('all');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [certRegId, setCertRegId] = useState(null);

  // USN setup for legacy accounts without USN
  const [usnInput, setUsnInput] = useState('');
  const [savingUsn, setSavingUsn] = useState(false);

  const loadMyRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await registrationsApi.getMyRegistrations();
      if (res.success && res.registrations) {
        setRegistrations(res.registrations);
      }
    } catch (err) {
      console.error('Failed to load registrations:', err);
      toast.error('Failed to load your event registrations.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadMyRegistrations();
  }, [loadMyRegistrations]);

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;

    try {
      setCancelLoading(true);
      const res = await registrationsApi.cancelRegistration(cancelTarget._id);
      if (res.success) {
        toast.info('Registration successfully cancelled.');
        setCancelTarget(null);
        await loadMyRegistrations();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to cancel registration.');
    } finally {
      setCancelLoading(false);
    }
  };

  const handleSaveUsn = async (e) => {
    e.preventDefault();
    const cleaned = usnInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{5,20}$/.test(cleaned)) {
      toast.error('USN must be 5 to 20 alphanumeric characters (e.g. 1MS22CS001).');
      return;
    }
    try {
      setSavingUsn(true);
      await updateProfile({ usn: cleaned });
      toast.success('Your USN has been saved to your profile.');
    } catch (err) {
      toast.error(err.message || 'Failed to save USN.');
    } finally {
      setSavingUsn(false);
    }
  };

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const activeRegistrations = registrations.filter(
    (r) => r.status === 'registered' || r.status === 'attended' || r.status === 'absent'
  );
  const upcomingRegistrations = activeRegistrations.filter(
    (r) => r.event && new Date(r.event.eventDate).getTime() >= now.getTime()
  );
  const attendedRegistrations = registrations.filter((r) => r.status === 'attended');

  const filteredList = registrations.filter((r) => {
    if (filterTab === 'all') return true;
    if (filterTab === 'upcoming') {
      return (
        r.status === 'registered' &&
        r.event &&
        new Date(r.event.eventDate).getTime() >= now.getTime()
      );
    }
    if (filterTab === 'past') {
      return r.event && new Date(r.event.eventDate).getTime() < now.getTime();
    }
    if (filterTab === 'attended') {
      return r.status === 'attended';
    }
    return true;
  });

  return (
    <div className="page-container container">
      {/* Welcome Banner */}
      <div
        className="card"
        style={{
          padding: '2rem',
          marginBottom: '2rem',
          background: 'linear-gradient(135deg, #ffffff 0%, var(--color-bg-subtle) 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1.5rem',
        }}
      >
        <div>
          <div className="flex items-center gap-2" style={{ marginBottom: '0.5rem', flexWrap: 'wrap' }}>
            <span className="badge badge-primary">Student Portal</span>
            {user?.usn && (
              <span className="badge badge-neutral" style={{ fontFamily: 'monospace' }}>
                USN: {user.usn}
              </span>
            )}
          </div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '0.25rem' }}>
            Welcome back, {user?.name}!
          </h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
            View your registered events, attendance status, and download participation certificates.
          </p>
        </div>

        <Link to="/events" className="btn btn-primary flex items-center gap-2">
          <Ticket size={18} />
          <span>Discover More Events</span>
        </Link>
      </div>

      {/* Legacy Profile USN Completion Banner */}
      {user?.role === 'student' && !user?.usn && (
        <div
          className="card"
          style={{
            padding: '1.25rem 1.5rem',
            marginBottom: '2rem',
            borderColor: 'var(--color-warning)',
            backgroundColor: 'var(--color-warning-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ color: 'var(--color-warning-dark)' }}>
            <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Hash size={16} />
              <span>Add your USN (University Seat Number)</span>
            </div>
            <p style={{ fontSize: '0.85rem', margin: 0, color: 'var(--color-warning-dark)' }}>
              A valid USN is required to register for new campus events and appear on attendance rosters.
            </p>
          </div>
          <form onSubmit={handleSaveUsn} className="flex items-center gap-2">
            <input
              type="text"
              value={usnInput}
              onChange={(e) => setUsnInput(e.target.value.toUpperCase())}
              placeholder="e.g. 1MS22CS001"
              className="form-input"
              style={{ width: '180px', backgroundColor: '#fff' }}
              maxLength={20}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingUsn}>
              {savingUsn ? 'Saving...' : 'Save USN'}
            </button>
          </form>
        </div>
      )}

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 grid-cols-3 gap-6" style={{ marginBottom: '2.5rem' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e0e7ff', color: '#4338ca' }}>
            <Ticket size={24} />
          </div>
          <div>
            <div className="stat-value">{activeRegistrations.length}</div>
            <div className="stat-label">My Registered Events</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>
            <Calendar size={24} />
          </div>
          <div>
            <div className="stat-value">{upcomingRegistrations.length}</div>
            <div className="stat-label">Upcoming Events</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
            <Award size={24} />
          </div>
          <div>
            <div className="stat-value">{attendedRegistrations.length}</div>
            <div className="stat-label">Certificates Earned</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.5rem',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <button
          onClick={() => setFilterTab('all')}
          className={`btn btn-sm ${filterTab === 'all' ? 'btn-primary' : 'btn-secondary'}`}
        >
          All Registrations ({registrations.length})
        </button>
        <button
          onClick={() => setFilterTab('upcoming')}
          className={`btn btn-sm ${filterTab === 'upcoming' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Upcoming ({upcomingRegistrations.length})
        </button>
        <button
          onClick={() => setFilterTab('attended')}
          className={`btn btn-sm ${filterTab === 'attended' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Attended & Certified ({attendedRegistrations.length})
        </button>
        <button
          onClick={() => setFilterTab('past')}
          className={`btn btn-sm ${filterTab === 'past' ? 'btn-primary' : 'btn-secondary'}`}
        >
          Past Events
        </button>
      </div>

      {/* Registrations Content */}
      {loading ? (
        <TableSkeleton rows={4} cols={6} />
      ) : filteredList.length > 0 ? (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event Title</th>
                <th>Category</th>
                <th>Event Date & Venue</th>
                <th>Registration</th>
                <th>Attendance</th>
                <th>Certificate</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.map((reg) => {
                const event = reg.event;
                if (!event) return null;

                const eventDateFormatted = new Date(event.eventDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                const isPast = new Date(event.eventDate).getTime() < now.getTime();

                return (
                  <tr key={reg._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        <Link to={`/events/${event._id}`} style={{ color: 'inherit' }}>
                          {event.title}
                        </Link>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        Organized by {event.organizer}
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-cat-${(event.category || 'other').toLowerCase()}`}>
                        {event.category}
                      </span>
                    </td>
                    <td>
                      <div>{eventDateFormatted} • {event.startTime}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {event.venue}
                      </div>
                    </td>
                    <td>
                      {reg.status === 'cancelled' ? (
                        <span className="badge badge-neutral">Cancelled</span>
                      ) : (
                        <span className="badge badge-success">Confirmed</span>
                      )}
                    </td>
                    <td>
                      {reg.status === 'attended' && (
                        <span className="badge badge-primary">Present</span>
                      )}
                      {reg.status === 'absent' && (
                        <span className="badge badge-danger">Absent</span>
                      )}
                      {reg.status === 'registered' && (
                        <span className="badge badge-info">Pending</span>
                      )}
                      {reg.status === 'cancelled' && (
                        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>—</span>
                      )}
                    </td>
                    <td>
                      {reg.status === 'attended' ? (
                        <button
                          type="button"
                          onClick={() => setCertRegId(reg._id)}
                          className="btn btn-primary btn-sm flex items-center gap-1"
                        >
                          <Award size={14} />
                          <span>Certificate PDF</span>
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          Not Available
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/events/${event._id}`}
                          className="btn btn-secondary btn-sm"
                          title="View Details"
                        >
                          <ExternalLink size={14} />
                        </Link>

                        {reg.status === 'registered' && !isPast && (
                          <button
                            onClick={() => setCancelTarget(reg)}
                            className="btn btn-danger-outline btn-sm"
                            title="Cancel Registration"
                          >
                            Cancel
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
      ) : (
        <EmptyState
          icon={Ticket}
          title="No registrations found"
          description="You have not registered for any events matching this filter. Explore campus activities and reserve your seat today!"
          actionLabel="Explore Campus Events"
          onAction={() => (window.location.href = '/events')}
        />
      )}

      {/* Cancellation Dialog */}
      <ConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelConfirm}
        title="Cancel Event Registration?"
        message={`Are you sure you want to cancel your seat for "${cancelTarget?.event?.title}"? This will free your seat for other students.`}
        confirmText="Yes, Cancel Registration"
        type="danger"
        isLoading={cancelLoading}
      />

      {/* Digital Certificate Modal */}
      <CertificateModal
        isOpen={!!certRegId}
        onClose={() => setCertRegId(null)}
        registrationId={certRegId}
      />
    </div>
  );
};
