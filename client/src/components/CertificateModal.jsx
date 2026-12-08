import React, { useState, useEffect } from 'react';
import { Modal } from './Modal.jsx';
import { registrationsApi } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Award, Download, Loader2, ShieldCheck } from 'lucide-react';

export const CertificateModal = ({ isOpen, onClose, registrationId }) => {
  const toast = useToast();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen || !registrationId) return;
    const fetchCert = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await registrationsApi.getCertificate(registrationId);
        if (res.success && res.certificate) {
          setCert(res.certificate);
        }
      } catch (err) {
        setError(err.message || 'Unable to load certificate.');
      } finally {
        setLoading(false);
      }
    };
    fetchCert();
  }, [isOpen, registrationId]);

  const handleDownloadPdf = async () => {
    if (!registrationId) return;
    try {
      setDownloading(true);
      const filename = `EventEase-Certificate-${cert?.usn || cert?.certificateId || 'participant'}.pdf`;
      await registrationsApi.downloadCertificatePdf(registrationId, filename);
      toast.success('Certificate PDF downloaded!');
    } catch (err) {
      toast.error(err.message || 'Failed to download PDF.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Digital Certificate of Participation"
      maxWidth="720px"
      footer={
        <>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
          {cert && (
            <button
              type="button"
              className="btn btn-primary btn-sm flex items-center gap-2"
              onClick={handleDownloadPdf}
              disabled={downloading}
            >
              {downloading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Preparing PDF...</span>
                </>
              ) : (
                <>
                  <Download size={16} />
                  <span>Download PDF Certificate</span>
                </>
              )}
            </button>
          )}
        </>
      }
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem 0' }}>
          <Loader2 size={32} className="animate-spin" style={{ margin: '0 auto 0.75rem', color: 'var(--color-primary)' }} />
          <p style={{ color: 'var(--color-text-secondary)' }}>Generating your verified certificate...</p>
        </div>
      ) : error ? (
        <div
          style={{
            padding: '1.5rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--color-danger-light)',
            color: 'var(--color-danger-dark)',
            textAlign: 'center',
          }}
        >
          {error}
        </div>
      ) : cert ? (
        <div
          style={{
            border: '4px double var(--color-primary)',
            borderRadius: 'var(--radius-lg)',
            padding: '2.25rem 2rem',
            background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 45%, #f5f3ff 100%)',
            textAlign: 'center',
            position: 'relative',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.35rem 0.9rem',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: '1rem',
            }}
          >
            <Award size={15} />
            <span>EventEase AI Verified</span>
          </div>

          <h2 style={{ fontSize: '1.75rem', letterSpacing: '0.03em', marginBottom: '0.5rem', color: 'var(--color-text-primary)' }}>
            CERTIFICATE OF PARTICIPATION
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            This is to proudly certify that
          </p>

          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-primary)', marginBottom: '0.25rem' }}>
            {cert.studentName}
          </div>
          {cert.usn && (
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: '1rem', letterSpacing: '0.05em' }}>
              USN: {cert.usn}
            </div>
          )}

          <p style={{ fontSize: '0.9375rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>
            has actively participated in and attended
          </p>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.35rem' }}>
            {cert.eventName}
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '1.75rem' }}>
            Held on{' '}
            {new Date(cert.eventDate).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}{' '}
            • Organized by {cert.organizer}
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid var(--color-border)',
              paddingTop: '1rem',
              fontSize: '0.75rem',
              color: 'var(--color-text-muted)',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <span>
              Issued: {new Date(cert.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </span>
            <span className="flex items-center gap-1" style={{ color: 'var(--color-success-dark)', fontWeight: 600 }}>
              <ShieldCheck size={14} />
              ID: {cert.certificateId}
            </span>
          </div>
        </div>
      ) : null}
    </Modal>
  );
};
