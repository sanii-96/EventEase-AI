import React, { useEffect, useState, useCallback } from 'react';
import { eventsApi, registrationsApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { TableSkeleton } from '../components/LoadingSkeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { CertificateModal } from '../components/CertificateModal.jsx';
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Check,
  Download,
  Award,
} from 'lucide-react';

export const AdminRegistrationsPage = () => {
  const toast = useToast();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [registrations, setRegistrations] = useState([]);
  const [summary, setSummary] = useState({ total: 0, attended: 0, notAttended: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [certRegId, setCertRegId] = useState(null);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await eventsApi.getEvents({ limit: 100, status: 'all' });
        if (res.success && res.events) {
          setEvents(res.events);
        }
      } catch (err) {
        console.error('Failed to load events for dropdown:', err);
      }
    };
    fetchEvents();
  }, []);

  const loadRegistrations = useCallback(async () => {
    try {
      setLoading(true);
      let res;
      if (selectedEventId && selectedEventId !== 'all') {
        res = await registrationsApi.getEventRegistrations(selectedEventId, {
          search: searchTerm,
          status: statusFilter,
        });
        if (res.success && res.registrations) {
          setRegistrations(res.registrations);
          if (res.summary) {
            setSummary(res.summary);
          }
        }
      } else {
        res = await registrationsApi.getAllRegistrations({ limit: 200 });
        if (res.success && res.registrations) {
          const allList = res.registrations;
          setSummary({
            total: allList.filter((r) => r.status !== 'cancelled').length,
            attended: allList.filter((r) => r.status === 'attended').length,
            notAttended: allList.filter(
              (r) => r.status === 'registered' || r.status === 'absent'
            ).length,
          });

          let list = allList;
          if (statusFilter !== 'all') {
            if (statusFilter === 'not_attended') {
              list = list.filter((r) => r.status === 'registered' || r.status === 'absent');
            } else {
              list = list.filter((r) => r.status === statusFilter);
            }
          }
          if (searchTerm.trim()) {
            const term = searchTerm.trim().toLowerCase();
            list = list.filter((r) => {
              const name = r.student?.name?.toLowerCase() || '';
              const email = r.student?.email?.toLowerCase() || '';
              const usn = (r.student?.usn || r.usn || r.resolvedUsn || '').toLowerCase();
              const evtTitle = r.event?.title?.toLowerCase() || '';
              return (
                name.includes(term) ||
                email.includes(term) ||
                usn.includes(term) ||
                evtTitle.includes(term)
              );
            });
          }
          setRegistrations(list);
        }
      }
    } catch (err) {
      console.error('Failed to load registrations:', err);
      toast.error('Failed to load event participants.');
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, searchTerm, statusFilter, toast]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const handleUpdateStatus = async (regId, nextStatus) => {
    try {
      setActionLoadingId(regId);
      const res = await registrationsApi.updateRegistrationStatus(regId, nextStatus);
      if (res.success) {
        const label =
          nextStatus === 'attended'
            ? 'Present (Attended)'
            : nextStatus === 'absent'
            ? 'Absent'
            : nextStatus;
        toast.success(`Attendance updated to '${label}'.`);
        await loadRegistrations();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update attendance.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleExportCsv = () => {
    if (!registrations || registrations.length === 0) {
      toast.warning('No registration records to export.');
      return;
    }

    const escapeCsv = (val) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = ['Student Name', 'USN', 'College Email', 'Event', 'Registration Date', 'Attendance', 'Certificate Eligible'];
    const rows = registrations.map((reg) => {
      const usn = reg.student?.usn || reg.usn || reg.resolvedUsn || 'Not Provided';
      const eventTitle = reg.event?.title || selectedEvent?.title || 'Unknown Event';
      const regDate = new Date(reg.registeredAt).toISOString().split('T')[0];
      const attendanceLabel =
        reg.status === 'attended'
          ? 'Present'
          : reg.status === 'absent'
          ? 'Absent'
          : reg.status === 'cancelled'
          ? 'Cancelled'
          : 'Not Marked';
      const eligible = reg.status === 'attended' ? 'Yes' : 'No';
      return [
        escapeCsv(reg.student?.name || 'N/A'),
        escapeCsv(usn),
        escapeCsv(reg.student?.email || 'N/A'),
        escapeCsv(eventTitle),
        escapeCsv(regDate),
        escapeCsv(attendanceLabel),
        escapeCsv(eligible),
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `eventease-registrations-${selectedEventId === 'all' ? 'all' : selectedEventId}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success('Registrations exported to CSV.');
  };

  const selectedEvent = events.find((e) => e._id === selectedEventId);

  return (
    <div className="page-container container">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '0.25rem' }}>Participant & Attendance Management</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
            View registered students with USN, mark Present/Absent attendance, verify certificate eligibility, and export CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="btn btn-secondary flex items-center gap-2"
          disabled={loading || registrations.length === 0}
        >
          <Download size={16} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Attendance Summary Cards */}
      <div className="grid grid-cols-1 grid-cols-3 gap-6" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e0e7ff', color: '#4338ca' }}>
            <Users size={24} />
          </div>
          <div>
            <div className="stat-value">{summary.total}</div>
            <div className="stat-label">Total Registrations</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="stat-value">{summary.attended}</div>
            <div className="stat-label">Present (Attended)</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-value">{summary.notAttended}</div>
            <div className="stat-label">Not Attended</div>
          </div>
        </div>
      </div>

      {/* Event Selector & Controls Bar */}
      <div className="card" style={{ padding: '1.25rem', marginBottom: '2rem' }}>
        <div className="flex flex-col gap-4">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
            <div>
              <label className="form-label">Filter by Event</label>
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="form-select"
              >
                <option value="all">All Events ({events.length})</option>
                {events.map((evt) => (
                  <option key={evt._id} value={evt._id}>
                    {evt.title} ({evt.registeredCount || 0}/{evt.capacity})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Attendance Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-select"
              >
                <option value="all">All Statuses</option>
                <option value="attended">Present (Attended)</option>
                <option value="not_attended">Not Attended (Pending / Absent)</option>
                <option value="registered">Registered (Pending)</option>
                <option value="absent">Absent</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="form-label">Search Student (Name, USN, or Email)</label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-text-muted)',
                  }}
                />
                <input
                  type="text"
                  placeholder="Name, USN (e.g. 1MS22CS001), or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '36px' }}
                />
              </div>
            </div>
          </div>

          {selectedEvent && (
            <div
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--color-bg-subtle)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.875rem',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div>
                <strong>Event:</strong> {selectedEvent.title} (
                {new Date(selectedEvent.eventDate).toLocaleDateString()})
              </div>
              <div>
                <strong>Capacity:</strong> {selectedEvent.registeredCount || 0} /{' '}
                {selectedEvent.capacity} (
                {selectedEvent.availableSeats !== undefined
                  ? `${selectedEvent.availableSeats} open`
                  : 'N/A'}
                )
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Participant Records Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={7} />
      ) : registrations.length > 0 ? (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>USN</th>
                <th>College Email</th>
                {selectedEventId === 'all' && <th>Event</th>}
                <th>Registration Date</th>
                <th>Attendance</th>
                <th>Certificate</th>
                <th>Mark Attendance</th>
              </tr>
            </thead>
            <tbody>
              {registrations.map((reg) => {
                const isActionLoading = actionLoadingId === reg._id;
                const displayUsn = reg.student?.usn || reg.usn || reg.resolvedUsn || '';
                return (
                  <tr key={reg._id}>
                    <td style={{ fontWeight: 600 }}>{reg.student?.name || 'N/A'}</td>
                    <td>
                      {displayUsn ? (
                        <span
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            fontSize: '0.8125rem',
                            backgroundColor: 'var(--color-bg-subtle)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--color-border)',
                          }}
                        >
                          {displayUsn}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>—</span>
                      )}
                    </td>
                    <td>{reg.student?.email || 'N/A'}</td>
                    {selectedEventId === 'all' && (
                      <td>{reg.event?.title || selectedEvent?.title || 'Unknown Event'}</td>
                    )}
                    <td>
                      {new Date(reg.registeredAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td>
                      {reg.status === 'registered' && (
                        <span className="badge badge-info">Pending</span>
                      )}
                      {reg.status === 'attended' && (
                        <span className="badge badge-success">Present</span>
                      )}
                      {reg.status === 'absent' && (
                        <span className="badge badge-danger">Absent</span>
                      )}
                      {reg.status === 'cancelled' && (
                        <span className="badge badge-neutral">Cancelled</span>
                      )}
                    </td>
                    <td>
                      {reg.status === 'attended' ? (
                        <button
                          type="button"
                          onClick={() => setCertRegId(reg._id)}
                          className="btn btn-outline btn-sm flex items-center gap-1"
                          title="View Eligible Certificate"
                        >
                          <Award size={14} />
                          <span>Eligible</span>
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                          Not Eligible
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        {reg.status !== 'attended' && reg.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(reg._id, 'attended')}
                            disabled={isActionLoading}
                            className="btn btn-primary btn-sm flex items-center gap-1"
                            title="Mark Student Present"
                          >
                            <Check size={14} />
                            <span>Present</span>
                          </button>
                        )}

                        {reg.status !== 'absent' && reg.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(reg._id, 'absent')}
                            disabled={isActionLoading}
                            className="btn btn-secondary btn-sm flex items-center gap-1"
                            title="Mark Student Absent"
                          >
                            <XCircle size={14} />
                            <span>Absent</span>
                          </button>
                        )}

                        {reg.status === 'cancelled' && (
                          <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                            Cancelled by Student
                          </span>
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
          icon={Users}
          title="No participants found"
          description="There are no registrations matching your selected event, attendance status, or search filter."
        />
      )}

      {/* Certificate Preview Modal */}
      <CertificateModal
        isOpen={!!certRegId}
        onClose={() => setCertRegId(null)}
        registrationId={certRegId}
      />
    </div>
  );
};
