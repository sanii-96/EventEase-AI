import mongoose from 'mongoose';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../models/Event.js';
import { REGISTRATION_STATUSES } from '../models/Registration.js';

export const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ID format for parameter '${paramName}': ${id}`,
      });
    }
    next();
  };
};

export const validateRegister = (req, res, next) => {
  const { name, email, password, usn } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!email || !emailRegex.test(email.trim())) {
    errors.push('A valid email address is required');
  }

  const normalizedUsn = typeof usn === 'string' ? usn.trim().toUpperCase() : '';
  if (!normalizedUsn || !/^[A-Z0-9]{5,20}$/.test(normalizedUsn)) {
    errors.push('A valid USN (5 to 20 alphanumeric characters, e.g. 1MS22CS001) is required');
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters long');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  next();
};

export const validateProfileUpdate = (req, res, next) => {
  const { usn, name } = req.body;
  const errors = [];

  if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
    errors.push('Name must be at least 2 characters long');
  }

  if (usn !== undefined) {
    const normalizedUsn = typeof usn === 'string' ? usn.trim().toUpperCase() : '';
    if (!/^[A-Z0-9]{5,20}$/.test(normalizedUsn)) {
      errors.push('USN must be 5 to 20 alphanumeric characters (e.g. 1MS22CS001)');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0],
      errors,
    });
  }

  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];

  if (!email || typeof email !== 'string') {
    errors.push('Email is required');
  }

  if (!password || typeof password !== 'string') {
    errors.push('Password is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  next();
};

export const validateEventPayload = (req, res, next) => {
  const {
    title,
    description,
    category,
    eventDate,
    startTime,
    endTime,
    venue,
    organizer,
    capacity,
  } = req.body;

  const errors = [];

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    errors.push('Title must be at least 3 characters');
  }

  if (!description || typeof description !== 'string' || description.trim().length < 10) {
    errors.push('Description must be at least 10 characters');
  }

  if (!category || !EVENT_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
  }

  if (!eventDate || isNaN(Date.parse(eventDate))) {
    errors.push('A valid event date is required');
  }

  if (!startTime || typeof startTime !== 'string' || !startTime.trim()) {
    errors.push('Start time is required');
  }

  if (!endTime || typeof endTime !== 'string' || !endTime.trim()) {
    errors.push('End time is required');
  }

  if (!venue || typeof venue !== 'string' || !venue.trim()) {
    errors.push('Venue is required');
  }

  if (!organizer || typeof organizer !== 'string' || !organizer.trim()) {
    errors.push('Organizer is required');
  }

  const parsedCapacity = parseInt(capacity, 10);
  if (isNaN(parsedCapacity) || parsedCapacity < 1 || parsedCapacity > 10000) {
    errors.push('Capacity must be a positive integer between 1 and 10000');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  next();
};

export const validateEventStatus = (req, res, next) => {
  const { status } = req.body;
  if (!status || !EVENT_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status. Must be one of: ${EVENT_STATUSES.join(', ')}`,
    });
  }
  next();
};

export const validateRegistrationStatus = (req, res, next) => {
  const { status } = req.body;
  if (!status || !REGISTRATION_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid registration status. Must be one of: ${REGISTRATION_STATUSES.join(', ')}`,
    });
  }
  next();
};

export const validateAiPrompt = (req, res, next) => {
  const { title, category } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || title.trim().length < 2) {
    errors.push('Event title is required for AI generation');
  }

  if (!category || typeof category !== 'string') {
    errors.push('Event category is required for AI generation');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
    });
  }

  next();
};
