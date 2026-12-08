import React, { useState } from 'react';
import { Modal } from './Modal.jsx';
import { aiApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Sparkles, RefreshCw, Check, AlertCircle, Copy, AlertTriangle } from 'lucide-react';

export const AiDescriptionModal = ({
  isOpen,
  onClose,
  initialData = {},
  existingDescription = '',
  onApplyDescription,
}) => {
  const toast = useToast();

  const [form, setForm] = useState({
    title: initialData.title || '',
    category: initialData.category || 'Technical',
    eventType: '',
    targetAudience: 'College undergraduate & postgraduate students',
    eventDate: initialData.eventDate ? initialData.eventDate.split('T')[0] : '',
    venue: initialData.venue || '',
    organizer: initialData.organizer || '',
    speakers: '',
    objectives: '',
    keyActivities: '',
    registrationInfo: initialData.capacity ? `Capacity limited to ${initialData.capacity} participants` : '',
    tone: 'Professional & Engaging',
  });

  const [loading, setLoading] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const [apiError, setApiError] = useState(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setForm((prev) => ({
        ...prev,
        title: initialData.title || prev.title,
        category: initialData.category || prev.category,
        venue: initialData.venue || prev.venue,
        organizer: initialData.organizer || prev.organizer,
        eventDate: initialData.eventDate ? initialData.eventDate.split('T')[0] : prev.eventDate,
        registrationInfo:
          initialData.capacity && !prev.registrationInfo
            ? `Capacity limited to ${initialData.capacity} participants`
            : prev.registrationInfo,
      }));
      setApiError(null);
      setConfirmOverwrite(false);
    }
  }, [isOpen, initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleGenerate = async () => {
    if (!form.title.trim()) {
      toast.error('Please enter an event title before generating a description.');
      return;
    }

    setLoading(true);
    setApiError(null);
    setConfirmOverwrite(false);

    try {
      const res = await aiApi.generateDescription(form);
      if (res.success && res.description) {
        setGeneratedText(res.description);
        toast.success('Event description generated with Gemini AI.');
      } else {
        throw new Error('AI returned an empty response.');
      }
    } catch (err) {
      console.error('[AI Generator Error]', err);
      setApiError(err.message || 'Failed to generate event description.');
      toast.error(err.message || 'AI Generation Failed');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!generatedText.trim()) {
      toast.warning('Generate a description first or write one in the text area.');
      return;
    }

    // Never overwrite an existing manually written description without confirmation
    if (existingDescription && existingDescription.trim().length > 0 && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }

    onApplyDescription(generatedText.trim());
    toast.success('AI description inserted into event form.');
    setConfirmOverwrite(false);
    onClose();
  };

  const handleCopy = () => {
    if (!generatedText.trim()) return;
    navigator.clipboard.writeText(generatedText);
    toast.info('Copied generated text to clipboard.');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Generate Event Description with Gemini AI"
      maxWidth="820px"
      footer={
        <>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          {generatedText && !confirmOverwrite && (
            <button
              type="button"
              className="btn btn-primary btn-sm flex items-center gap-1"
              onClick={handleApply}
            >
              <Check size={16} />
              <span>Insert Into Event Form</span>
            </button>
          )}
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        <div
          style={{
            padding: '0.875rem 1rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--color-primary-light)',
            color: 'var(--color-primary-dark)',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <Sparkles size={20} color="var(--color-primary)" style={{ flexShrink: 0 }} />
          <span>
            Enter specific event details below so Gemini AI can craft a structured, organizer-grade description
            tailored to your event.
          </span>
        </div>

        <div className="grid grid-cols-1 grid-cols-2 gap-4">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">
              Event Name <span className="required">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Cloud Native & Kubernetes Workshop"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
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

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Event Type / Format</label>
            <input
              type="text"
              name="eventType"
              value={form.eventType}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Hands-on Lab, 24-Hour Hackathon, Guest Lecture"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Target Audience</label>
            <input
              type="text"
              name="targetAudience"
              value={form.targetAudience}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. 2nd & 3rd year CSE/ISE students"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Organizer / Department</label>
            <input
              type="text"
              name="organizer"
              value={form.organizer}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Department of CSE & IEEE Chapter"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Speakers / Guests (Optional)</label>
            <input
              type="text"
              name="speakers"
              value={form.speakers}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Dr. Meera Nair, Principal Architect"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Event Date</label>
            <input
              type="date"
              name="eventDate"
              value={form.eventDate}
              onChange={handleChange}
              className="form-input"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Venue</label>
            <input
              type="text"
              name="venue"
              value={form.venue}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Main Auditorium / Lab 302"
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Event Objectives</label>
          <input
            type="text"
            name="objectives"
            value={form.objectives}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g. Introduce practical container orchestration and cloud deployment workflows"
          />
        </div>

        <div className="grid grid-cols-1 grid-cols-2 gap-4">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Activities & Highlights</label>
            <input
              type="text"
              name="keyActivities"
              value={form.keyActivities}
              onChange={handleChange}
              className="form-input"
              placeholder="e.g. Live coding session, architecture Q&A, team mini-challenge"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Writing Tone & Style</label>
            <select
              name="tone"
              value={form.tone}
              onChange={handleChange}
              className="form-select"
            >
              <option value="Professional & Engaging">Professional & Engaging</option>
              <option value="Formal & Academic">Formal & Academic</option>
              <option value="Friendly & Informative">Friendly & Informative</option>
              <option value="Energetic & Student-Focused">Energetic & Student-Focused</option>
            </select>
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Registration Information (Optional)</label>
          <input
            type="text"
            name="registrationInfo"
            value={form.registrationInfo}
            onChange={handleChange}
            className="form-input"
            placeholder="e.g. Open to all branches, bring laptops, certificates provided to attendees"
          />
        </div>

        <div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={loading}
            style={{ width: '100%', gap: '0.625rem' }}
          >
            {loading ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Generating Description with Gemini AI...</span>
              </>
            ) : (
              <>
                <Sparkles size={18} />
                <span>{generatedText ? 'Regenerate Description' : 'Generate Description'}</span>
              </>
            )}
          </button>
        </div>

        {apiError && (
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-danger-light)',
              color: 'var(--color-danger-dark)',
              fontSize: '0.875rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div className="flex items-center gap-2" style={{ fontWeight: 700 }}>
              <AlertCircle size={18} color="var(--color-danger)" />
              <span>AI Generation Notice</span>
            </div>
            <p style={{ lineHeight: '1.5', margin: 0, color: 'var(--color-danger-dark)' }}>
              {apiError}
            </p>
            <p style={{ fontSize: '0.8125rem', margin: 0, color: 'var(--color-danger-dark)' }}>
              You can retry or close this modal and write the event description manually in the form.
            </p>
          </div>
        )}

        {confirmOverwrite && (
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-warning-light)',
              color: 'var(--color-warning-dark)',
              fontSize: '0.875rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div className="flex items-center gap-2" style={{ fontWeight: 600 }}>
              <AlertTriangle size={18} />
              <span>Your event form already has a description. Overwrite it?</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmOverwrite(false)}
              >
                Keep Existing
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleApply}
              >
                Confirm Replace
              </button>
            </div>
          </div>
        )}

        {generatedText && (
          <div className="form-group" style={{ marginBottom: 0 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: '0.375rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>
                Generated Event Description (Editable)
              </label>
              <button
                type="button"
                onClick={handleCopy}
                className="btn btn-secondary btn-sm"
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
              >
                <Copy size={13} />
                <span>Copy</span>
              </button>
            </div>
            <textarea
              value={generatedText}
              onChange={(e) => setGeneratedText(e.target.value)}
              className="form-textarea"
              style={{ minHeight: '200px', fontFamily: 'var(--font-family-body)', lineHeight: '1.6' }}
            />
            <div className="form-helper" style={{ textAlign: 'right' }}>
              {generatedText.length} characters
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
