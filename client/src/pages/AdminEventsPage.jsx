import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { AiDescriptionModal } from '../components/AiDescriptionModal.jsx';
import { TableSkeleton } from '../components/LoadingSkeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { getEventImageUrl } from '../utils/eventImages.js';
import {
  PlusCircle,
  Sparkles,
  Edit,
  Trash2,
  Search,
  ExternalLink,
  Loader2,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';

export const AdminEventsPage = () => {
  const toast = useToast();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Event Create / Edit Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const initialForm = {
    title: '',
    description: '',
    category: 'Technical',
    eventDate: '',
    startTime: '10:00 AM',
    endTime: '04:00 PM',
    venue: '',
    organizer: '',
    imageUrl: '',
    capacity: 100,
    status: 'draft',
  };

  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Destructive Action Confirmation State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await eventsApi.getEvents({
        limit: 100,
        status: statusFilter,
        search: searchTerm,
      });
      if (res.success) {
        setEvents(res.events || []);
      }
    } catch (err) {
      console.error('Failed to load events:', err);
      toast.error('Failed to load events for management.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, toast]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setForm(initialForm);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (evt) => {
    setEditingEvent(evt);
    setForm({
      title: evt.title || '',
      description: evt.description || '',
      category: evt.category || 'Technical',
      eventDate: evt.eventDate ? evt.eventDate.split('T')[0] : '',
      startTime: evt.startTime || '10:00 AM',
      endTime: evt.endTime || '04:00 PM',
      venue: evt.venue || '',
      organizer: evt.organizer || '',
      imageUrl: evt.imageUrl || '',
      capacity: evt.capacity || 100,
      status: evt.status || 'draft',
    });
    setIsFormOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (PNG, JPG, WEBP, GIF).');
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      toast.error('Image size must be 3MB or less.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setUploadingImage(true);
        const res = await eventsApi.uploadImage({
          imageData: reader.result,
          fileName: file.name,
        });
        if (res.success && res.imageUrl) {
          setForm((prev) => ({ ...prev, imageUrl: res.imageUrl }));
          toast.success('Event banner uploaded!');
        }
      } catch (err) {
        toast.error(err.message || 'Image upload failed.');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();

    if (!form.title.trim() || !form.description.trim() || !form.eventDate || !form.venue || !form.organizer) {
      toast.error('Please fill in all required fields.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingEvent) {
        const res = await eventsApi.updateEvent(editingEvent._id, form);
        if (res.success) {
          toast.success('Event updated successfully.');
        }
      } else {
        const res = await eventsApi.createEvent(form);
        if (res.success) {
          toast.success('Event created successfully.');
        }
      }
      setIsFormOpen(false);
      await loadEvents();
    } catch (err) {
      toast.error(err.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (evt) => {
    const nextStatus = evt.status === 'published' ? 'draft' : 'published';
    try {
      const res = await eventsApi.updateStatus(evt._id, nextStatus);
      if (res.success) {
        toast.success(`Event status changed to '${nextStatus}'.`);
        await loadEvents();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    try {
      setDeleteLoading(true);
      const res = await eventsApi.deleteEvent(deleteTarget._id);
      if (res.success) {
        toast.info('Event deleted.');
        setDeleteTarget(null);
        await loadEvents();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to delete event.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="page-container container">
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', marginBottom: '0.25rem' }}>Campus Event Management</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9375rem' }}>
            Create events, edit logistics, manage capacities, and use Gemini AI to generate descriptions.
          </p>
        </div>

        <button onClick={handleOpenCreate} className="btn btn-primary flex items-center gap-2">
          <PlusCircle size={18} />
          <span>Create New Event</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
          <input
            type="text"
            placeholder="Search events by title or venue..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '36px' }}
          />
        </div>

        <div style={{ width: '180px' }}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-select"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Events Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : events.length > 0 ? (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event Title</th>
                <th>Category</th>
                <th>Date & Venue</th>
                <th>Capacity & Registered</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((evt) => {
                const dateStr = evt.eventDate
                  ? new Date(evt.eventDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'N/A';

                return (
                  <tr key={evt._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <img
                          src={getEventImageUrl(evt)}
                          alt={evt.title}
                          style={{
                            width: '52px',
                            height: '38px',
                            objectFit: 'cover',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--color-border)',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 600 }}>{evt.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            Organizer: {evt.organizer}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-cat-${(evt.category || 'other').toLowerCase()}`}>
                        {evt.category}
                      </span>
                    </td>
                    <td>
                      <div>{dateStr}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {evt.venue}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {evt.registeredCount || 0} / {evt.capacity}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {evt.availableSeats || 0} seats open
                      </div>
                    </td>
                    <td>
                      {evt.status === 'published' && <span className="badge badge-success">Published</span>}
                      {evt.status === 'draft' && <span className="badge badge-warning">Draft</span>}
                      {evt.status === 'cancelled' && <span className="badge badge-danger">Cancelled</span>}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        {/* Publish/Unpublish Toggle */}
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(evt)}
                          className="btn btn-secondary btn-sm"
                          title={evt.status === 'published' ? 'Unpublish Event (Save Draft)' : 'Publish Event'}
                        >
                          {evt.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>

                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(evt)}
                          className="btn btn-secondary btn-sm"
                          title="Edit Event"
                        >
                          <Edit size={14} />
                        </button>

                        {/* Link to Public Details */}
                        <Link
                          to={`/events/${evt._id}`}
                          className="btn btn-secondary btn-sm"
                          title="View Live Page"
                        >
                          <ExternalLink size={14} />
                        </Link>

                        {/* Delete with Protection */}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(evt)}
                          className="btn btn-danger-outline btn-sm"
                          title="Delete Event"
                        >
                          <Trash2 size={14} />
                        </button>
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
          title="No events found"
          description="Create your first college event or adjust status filters."
          actionLabel="Create Event"
          onAction={handleOpenCreate}
        />
      )}

      {/* Create / Edit Event Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingEvent ? 'Edit College Event' : 'Create New College Event'}
        maxWidth="740px"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsFormOpen(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSaveEvent}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Saving to Database...</span>
                </>
              ) : (
                <span>{editingEvent ? 'Update Event' : 'Save Event'}</span>
              )}
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveEvent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Title & Category */}
          <div className="grid grid-cols-1 grid-cols-2 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Event Title <span className="required">*</span>
              </label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleFormChange}
                required
                className="form-input"
                placeholder="e.g. National Hackathon 2026"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Category <span className="required">*</span>
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleFormChange}
                className="form-select"
              >
                <option value="Technical">Technical</option>
                <option value="Workshop">Workshop</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Seminar">Seminar</option>
                <option value="Cultural">Cultural</option>
                <option value="Sports">Sports</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* AI Generator Trigger Banner */}
          <div
            style={{
              padding: '0.875rem 1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-primary-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              border: '1px solid #c7d2fe',
            }}
          >
            <div className="flex items-center gap-2" style={{ color: 'var(--color-primary-dark)', fontSize: '0.875rem' }}>
              <Sparkles size={18} color="var(--color-primary)" />
              <span>Need an attractive event description? Let Gemini AI author it!</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm flex items-center gap-1"
              onClick={() => setIsAiModalOpen(true)}
            >
              <Sparkles size={14} />
              <span>Generate with AI</span>
            </button>
          </div>

          {/* Description Textarea */}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Event Description <span className="required">*</span>
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleFormChange}
              required
              className="form-textarea"
              style={{ minHeight: '140px' }}
              placeholder="Provide event details, objectives, eligibility, and agenda..."
            />
          </div>

          {/* Date & Times */}
          <div className="grid grid-cols-1 grid-cols-3 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Event Date <span className="required">*</span>
              </label>
              <input
                type="date"
                name="eventDate"
                value={form.eventDate}
                onChange={handleFormChange}
                required
                className="form-input"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Start Time</label>
              <input
                type="text"
                name="startTime"
                value={form.startTime}
                onChange={handleFormChange}
                required
                className="form-input"
                placeholder="10:00 AM"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">End Time</label>
              <input
                type="text"
                name="endTime"
                value={form.endTime}
                onChange={handleFormChange}
                required
                className="form-input"
                placeholder="04:00 PM"
              />
            </div>
          </div>

          {/* Venue & Organizer */}
          <div className="grid grid-cols-1 grid-cols-2 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Venue <span className="required">*</span>
              </label>
              <input
                type="text"
                name="venue"
                value={form.venue}
                onChange={handleFormChange}
                required
                className="form-input"
                placeholder="e.g. Auditorium Hall B"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Organizer / Department <span className="required">*</span>
              </label>
              <input
                type="text"
                name="organizer"
                value={form.organizer}
                onChange={handleFormChange}
                required
                className="form-input"
                placeholder="e.g. Department of Computer Science"
              />
            </div>
          </div>

          {/* Capacity & Status */}
          <div className="grid grid-cols-1 grid-cols-2 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Max Capacity <span className="required">*</span>
              </label>
              <input
                type="number"
                name="capacity"
                value={form.capacity}
                onChange={handleFormChange}
                min="1"
                max="10000"
                required
                className="form-input"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Publication Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleFormChange}
                className="form-select"
              >
                <option value="draft">Draft (Private)</option>
                <option value="published">Published (Public)</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Event Banner Image Upload or URL */}
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
              <label className="form-label" style={{ marginBottom: 0, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ImageIcon size={16} color="var(--color-primary)" />
                <span>Event Banner / Cover Image</span>
              </label>
              <label className="btn btn-secondary btn-sm" style={{ cursor: uploadingImage ? 'wait' : 'pointer' }}>
                {uploadingImage ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload size={14} />
                    <span>Upload Image File</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageFileUpload}
                  style={{ display: 'none' }}
                  disabled={uploadingImage}
                />
              </label>
            </div>

            <input
              type="text"
              name="imageUrl"
              value={form.imageUrl}
              onChange={handleFormChange}
              className="form-input"
              placeholder="Or paste an image URL (https://...) — leave empty for category fallback"
            />

            {form.imageUrl && (
              <div className="flex items-center gap-3">
                <img
                  src={form.imageUrl}
                  alt="Event banner preview"
                  style={{
                    width: '120px',
                    height: '68px',
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                >
                  Remove Image
                </button>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* AI Description Generator Modal */}
      <AiDescriptionModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        initialData={form}
        existingDescription={form.description}
        onApplyDescription={(aiText) => {
          setForm((prev) => ({ ...prev, description: aiText }));
        }}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Campus Event?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? Note: If active registrations exist, cancel the event first.`}
        confirmText="Delete Event"
        type="danger"
        isLoading={deleteLoading}
      />
    </div>
  );
};
