import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { eventsApi, registrationsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { CertificateModal } from '../components/CertificateModal.jsx';
import { Modal } from '../components/Modal.jsx';
import { getEventImageUrl } from '../utils/eventImages.js';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Award,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowLeft,
  Share2,
  Ticket,
  Loader2,
} from 'lucide-react';

export const EventDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isStudent, isAdmin, updateProfile } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [imgAttempt, setImgAttempt] = useState(0);

  // Student registration state for this event
  const [myRegistration, setMyRegistration] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);
  const [showUsnModal, setShowUsnModal] = useState(false);
  const [usnInput, setUsnInput] = useState('');
  const [savingUsn, setSavingUsn] = useState(false);

  const loadEventData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await eventsApi.getEventById(id);
      if (res.success && res.event) {
        setEvent(res.event);
      }

      // If user is a logged-in student, check registration status
      if (isAuthenticated && isStudent) {
        try {
          const regRes = await registrationsApi.getMyRegistrations();
          if (regRes.success && regRes.registrations) {
            const currentReg = regRes.registrations.find(
              (r) => r.event?._id === id || r.event === id
            );
            setMyRegistration(currentReg || null);
          }
        } catch (e) {
          // ignore error fetching user registrations
        }
      }
    } catch (err) {
      console.error('Error fetching event details:', err);
      setError(err.message || 'Event not found or failed to load.');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, isStudent]);

  useEffect(() => {
    loadEventData();
  }, [loadEventData]);

  // Handle student registration
  const handleRegister = async () => {
    if (!isAuthenticated) {
      toast.info('Please log in with your student account to register for this event.');
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } });
      return;
    }

    if (isAdmin) {
      toast.warning('Administrators cannot register as event participants. Use a student account.');
      return;
    }

    if (!user?.usn) {
      setShowUsnModal(true);
      return;
    }

    try {
      setActionLoading(true);
      const res = await eventsApi.registerForEvent(id);
      if (res.success) {
        toast.success(res.message || 'Registration confirmed! See you at the event.');
        await loadEventData();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to register for this event.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle student cancellation
  const handleCancelRegistration = async () => {
    if (!myRegistration) return;

    try {
      setActionLoading(true);
      const res = await registrationsApi.cancelRegistration(myRegistration._id);
      if (res.success) {
        toast.info('Your registration has been cancelled.');
        setShowCancelModal(false);
        await loadEventData();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to cancel registration.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.info('Event URL copied to clipboard.');
    }
  };

  if (loading) {
    return (
      <div className="page-container container" style={{ textAlign: 'center', padding: '5rem 0' }}>
        <Loader2 size={36} className="animate-spin" style={{ margin: '0 auto 1rem auto', color: 'var(--color-primary)' }} />
        <p style={{ color: 'var(--color-text-secondary)' }}>Loading event information...</p>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="page-container container">
        <div className="card" style={{ padding: '3rem', textAlign: 'center', maxWidth: '600px', margin: '2rem auto' }}>
          <AlertCircle size={44} color="var(--color-danger)" style={{ margin: '0 auto 1rem auto' }} />
          <h2 style={{ marginBottom: '0.5rem' }}>Event Not Found</h2>
          <p style={{ marginBottom: '1.5rem', color: 'var(--color-text-secondary)' }}>
            {error || 'The requested event does not exist or may have been deleted.'}
          </p>
          <Link to="/events" className="btn btn-primary btn-sm">
            <ArrowLeft size={16} />
            <span>Browse All Events</span>
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Date TBD';

  const isPastEvent = new Date(event.eventDate).getTime() < new Date().setHours(0, 0, 0, 0);
  const isFull = event.isFull || (event.availableSeats !== undefined && event.availableSeats <= 0);
  const isRegistered = myRegistration && myRegistration.status === 'registered';
  const isAttended = myRegistration && myRegistration.status === 'attended';

  const categoryClass = `badge-cat-${(event.category || 'other').toLowerCase()}`;
  const fillPercentage = Math.min(100, Math.round(((event.registeredCount || 0) / (event.capacity || 1)) * 100));

  return (
    <div className="page-container container">
      {/* Back button */}
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/events" className="btn btn-secondary btn-sm flex items-center gap-1" style={{ width: 'fit-content' }}>
          <ArrowLeft size={14} />
          <span>Back to All Events</span>
        </Link>
      </div>

      <div className="grid grid-cols-1" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '2rem' }}>
        {/* Left Column: Event Hero Image & Complete Description */}
        <div>
          {/* Hero Banner Image */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '340px',
              borderRadius: 'var(--radius-xl)',
              overflow: 'hidden',
              backgroundColor: '#e2e8f0',
              marginBottom: '2rem',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <img
              src={getEventImageUrl(event, imgAttempt)}
              alt={event.title}
              onError={() => setImgAttempt((prev) => (prev < 2 ? prev + 1 : prev))}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                top: '16px',
                left: '16px',
                display: 'flex',
                gap: '8px',
              }}
            >
              <span className={`badge ${categoryClass}`}>{event.category}</span>
              {event.status === 'draft' && <span className="badge badge-warning">Draft</span>}
              {event.status === 'cancelled' && <span className="badge badge-danger">Cancelled</span>}
            </div>

            <button
              onClick={handleShare}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                border: 'none',
                borderRadius: 'var(--radius-full)',
                padding: '8px',
                cursor: 'pointer',
                display: 'flex',
                color: 'var(--color-text-primary)',
              }}
              title="Share Event"
              aria-label="Share Event"
            >
              <Share2 size={18} />
            </button>
          </div>

          {/* Event Title & Organizer */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h1 style={{ fontSize: '2.25rem', marginBottom: '0.5rem', lineHeight: '1.2' }}>
              {event.title}
            </h1>
            <p style={{ fontSize: '1rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              Organized by {event.organizer}
            </p>
          </div>

          {/* Full Markdown/Text Description */}
          <div className="card" style={{ padding: '2rem', marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
              About This Event
            </h2>
            <div
              style={{
                fontSize: '1rem',
                lineHeight: '1.8',
                color: 'var(--color-text-secondary)',
                whiteSpace: 'pre-line',
              }}
            >
              {event.description}
            </div>
          </div>
        </div>

        {/* Right Column: Registration Card & Key Logistics */}
        <div>
          <div
            className="card"
            style={{
              padding: '1.75rem',
              position: 'sticky',
              top: '90px',
              boxShadow: 'var(--shadow-md)',
              border: '1px solid var(--color-border)',
            }}
          >
            {/* Registration Action Status */}
            <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
              {isRegistered ? (
                <div
                  style={{
                    backgroundColor: 'var(--color-success-light)',
                    color: 'var(--color-success-dark)',
                    padding: '0.875rem',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    fontSize: '0.9375rem',
                  }}
                >
                  <CheckCircle2 size={20} color="var(--color-success)" />
                  <span>You Are Registered!</span>
                </div>
              ) : isAttended ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div
                    style={{
                      backgroundColor: 'var(--color-primary-light)',
                      color: 'var(--color-primary-dark)',
                      padding: '0.875rem',
                      borderRadius: 'var(--radius-md)',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <CheckCircle2 size={20} color="var(--color-primary)" />
                    <span>Attendance Verified (Present)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCertModal(true)}
                    className="btn btn-primary btn-sm flex items-center justify-center gap-2"
                    style={{ width: '100%' }}
                  >
                    <Award size={16} />
                    <span>View & Download Certificate</span>
                  </button>
                </div>
              ) : isPastEvent ? (
                <div
                  style={{
                    backgroundColor: 'var(--color-bg-subtle)',
                    color: 'var(--color-text-muted)',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.875rem',
                  }}
                >
                  This event took place in the past.
                </div>
              ) : isFull ? (
                <div
                  style={{
                    backgroundColor: 'var(--color-danger-light)',
                    color: 'var(--color-danger-dark)',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    fontWeight: 600,
                  }}
                >
                  Registration Closed (Maximum Capacity Reached)
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={handleRegister}
                  disabled={actionLoading}
                  style={{ width: '100%', gap: '0.5rem' }}
                >
                  {actionLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Confirming...</span>
                    </>
                  ) : (
                    <>
                      <Ticket size={20} />
                      <span>Register for Event</span>
                    </>
                  )}
                </button>
              )}

              {/* If already registered, provide cancel option */}
              {isRegistered && !isPastEvent && (
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="btn btn-danger-outline btn-sm"
                  style={{ width: '100%', marginTop: '0.75rem' }}
                >
                  Cancel My Registration
                </button>
              )}
            </div>

            {/* Capacity Meter */}
            <div style={{ marginBottom: '1.75rem', padding: '1rem', backgroundColor: 'var(--color-bg-subtle)', borderRadius: 'var(--radius-md)' }}>
              <div className="flex items-center justify-between" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                <span>Registration Capacity</span>
                <span>{event.registeredCount} / {event.capacity}</span>
              </div>
              <div className="capacity-bar" style={{ height: '10px' }}>
                <div
                  className={`capacity-fill ${
                    fillPercentage >= 90
                      ? 'capacity-fill-danger'
                      : fillPercentage >= 70
                      ? 'capacity-fill-warning'
                      : 'capacity-fill-safe'
                  }`}
                  style={{ width: `${fillPercentage}%` }}
                />
              </div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                <span>{event.availableSeats} seats remaining</span>
                <span>{fillPercentage}% full</span>
              </div>
            </div>

            {/* Logistics Information */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="flex items-start gap-3">
                <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '8px', borderRadius: 'var(--radius-md)', color: 'var(--color-primary)' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                    Date
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                    {formattedDate}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '8px', borderRadius: 'var(--radius-md)', color: 'var(--color-primary)' }}>
                  <Clock size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                    Time
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                    {event.startTime} - {event.endTime}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '8px', borderRadius: 'var(--radius-md)', color: 'var(--color-primary)' }}>
                  <MapPin size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                    Venue
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                    {event.venue}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div style={{ backgroundColor: 'var(--color-primary-light)', padding: '8px', borderRadius: 'var(--radius-md)', color: 'var(--color-primary)' }}>
                  <Users size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                    Organizer Contact
                  </div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600 }}>
                    {event.organizer}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Cancellation */}
      <ConfirmDialog
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={handleCancelRegistration}
        title="Cancel Event Registration?"
        message={`Are you sure you want to cancel your seat for "${event.title}"? Your seat will be released for other students to register.`}
        confirmText="Yes, Cancel Seat"
        type="danger"
        isLoading={actionLoading}
      />

      {/* Certificate Modal */}
      <CertificateModal
        isOpen={showCertModal}
        onClose={() => setShowCertModal(false)}
        registrationId={myRegistration?._id}
      />

      {/* USN Prompt Modal for legacy student accounts */}
      <Modal
        isOpen={showUsnModal}
        onClose={() => setShowUsnModal(false)}
        title="University Seat Number (USN) Required"
        maxWidth="460px"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowUsnModal(false)}
              disabled={savingUsn}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={savingUsn}
              onClick={async () => {
                const cleaned = usnInput.trim().toUpperCase();
                if (!/^[A-Z0-9]{5,20}$/.test(cleaned)) {
                  toast.error('Enter a valid USN (5-20 alphanumeric characters, e.g. 1MS22CS001).');
                  return;
                }
                try {
                  setSavingUsn(true);
                  await updateProfile({ usn: cleaned });
                  setShowUsnModal(false);
                  toast.success('USN saved! Completing event registration...');
                  const res = await eventsApi.registerForEvent(id);
                  if (res.success) {
                    toast.success(res.message || 'Registration confirmed!');
                    await loadEventData();
                  }
                } catch (err) {
                  toast.error(err.message || 'Failed to save USN.');
                } finally {
                  setSavingUsn(false);
                }
              }}
            >
              {savingUsn ? 'Saving...' : 'Save USN & Register'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
          Please enter your official University Seat Number (USN) to complete your event registration.
        </p>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">
            USN <span className="required">*</span>
          </label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g. 1MS22CS001"
            value={usnInput}
            onChange={(e) => setUsnInput(e.target.value.toUpperCase())}
            maxLength={20}
          />
        </div>
      </Modal>
    </div>
  );
};
