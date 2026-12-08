import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowRight } from 'lucide-react';
import { getEventImageUrl } from '../utils/eventImages.js';

export const EventCard = ({ event }) => {
  const [imgAttempt, setImgAttempt] = useState(0);

  useEffect(() => {
    setImgAttempt(0);
  }, [event._id, event.imageUrl]);

  const formattedDate = event.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Date TBD';

  const categoryClass = `badge-cat-${(event.category || 'other').toLowerCase()}`;
  const registeredCount = event.registeredCount || 0;
  const capacity = event.capacity || 1;
  const availableSeats = event.availableSeats !== undefined ? event.availableSeats : Math.max(0, capacity - registeredCount);
  const fillPercentage = Math.min(100, Math.round((registeredCount / capacity) * 100));

  let fillTone = 'capacity-fill-safe';
  if (fillPercentage >= 90) fillTone = 'capacity-fill-danger';
  else if (fillPercentage >= 70) fillTone = 'capacity-fill-warning';

  const imageSrc = getEventImageUrl(event, imgAttempt);

  return (
    <article className="card card-hover flex flex-col" style={{ height: '100%' }}>
      {/* Thumbnail Banner */}
      <div style={{ position: 'relative', width: '100%', height: '180px', overflow: 'hidden', backgroundColor: '#e2e8f0' }}>
        <img
          src={imageSrc}
          alt={event.title}
          onError={() => setImgAttempt((prev) => (prev < 2 ? prev + 1 : prev))}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform var(--transition-normal)',
          }}
          loading="lazy"
        />
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            display: 'flex',
            gap: '6px',
            flexWrap: 'wrap',
          }}
        >
          <span className={`badge ${categoryClass}`}>{event.category}</span>
          {event.status === 'draft' && <span className="badge badge-warning">Draft</span>}
          {event.status === 'cancelled' && <span className="badge badge-danger">Cancelled</span>}
        </div>

        {event.isFull || availableSeats <= 0 ? (
          <div
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
            }}
          >
            <span className="badge badge-danger" style={{ boxShadow: 'var(--shadow-sm)' }}>
              Housefull
            </span>
          </div>
        ) : null}
      </div>

      {/* Card Content */}
      <div className="card-body flex flex-col" style={{ flex: 1, padding: '1.25rem' }}>
        {/* Title */}
        <h3
          style={{
            fontSize: '1.15rem',
            marginBottom: '0.75rem',
            lineHeight: '1.35',
            color: 'var(--color-text-primary)',
          }}
        >
          <Link to={`/events/${event._id}`} style={{ color: 'inherit' }}>
            {event.title}
          </Link>
        </h3>

        {/* Details list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
          <div className="flex items-center gap-2">
            <Calendar size={15} color="var(--color-primary)" style={{ flexShrink: 0 }} />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={15} color="var(--color-text-muted)" style={{ flexShrink: 0 }} />
            <span>{event.startTime} - {event.endTime}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={15} color="var(--color-text-muted)" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {event.venue}
            </span>
          </div>
        </div>

        {/* Capacity status */}
        <div style={{ marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid var(--color-border)' }}>
          <div className="flex items-center justify-between" style={{ fontSize: '0.8125rem' }}>
            <span className="flex items-center gap-1" style={{ color: 'var(--color-text-muted)' }}>
              <Users size={14} />
              <span>{registeredCount} / {capacity} Registered</span>
            </span>
            <span
              style={{
                fontWeight: 600,
                color: availableSeats > 0 ? 'var(--color-success-dark)' : 'var(--color-danger)',
              }}
            >
              {availableSeats > 0 ? `${availableSeats} seats left` : 'Sold Out'}
            </span>
          </div>
          <div className="capacity-bar">
            <div
              className={`capacity-fill ${fillTone}`}
              style={{ width: `${fillPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card Action */}
      <div className="card-footer" style={{ padding: '0.875rem 1.25rem', backgroundColor: '#fcfcfd' }}>
        <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>
          By {event.organizer}
        </span>
        <Link to={`/events/${event._id}`} className="btn btn-primary btn-sm">
          <span>Details</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
};
