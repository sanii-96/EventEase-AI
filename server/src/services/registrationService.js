import { Registration } from '../models/Registration.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { Certificate } from '../models/Certificate.js';
import { issueCertificateForRegistration } from './certificateService.js';

export const registerStudentForEvent = async (studentId, eventId) => {
  // 1. Fetch student and verify USN
  const student = await User.findById(studentId);
  if (!student) {
    const error = new Error('Student account not found.');
    error.statusCode = 404;
    throw error;
  }

  const normalizedUsn = (student.usn || '').trim().toUpperCase();
  if (student.role === 'student' && !/^[A-Z0-9]{5,20}$/.test(normalizedUsn)) {
    const error = new Error(
      'A valid USN (University Seat Number) is required on your profile before registering for events.'
    );
    error.statusCode = 400;
    error.code = 'USN_REQUIRED';
    throw error;
  }

  // 2. Fetch event
  const event = await Event.findById(eventId);
  if (!event) {
    const error = new Error('Event not found');
    error.statusCode = 404;
    throw error;
  }

  // 3. Rule: Event must be published
  if (event.status !== 'published') {
    const error = new Error(
      `Cannot register for this event because it is currently ${event.status}.`
    );
    error.statusCode = 400;
    throw error;
  }

  // 4. Rule: Event must not be in the past
  const now = new Date();
  if (new Date(event.eventDate).getTime() < now.setHours(0, 0, 0, 0)) {
    const error = new Error('Cannot register for past events.');
    error.statusCode = 400;
    throw error;
  }

  // 5. Rule: Prevent duplicate active registration (by student OR by USN)
  const existingRegistration = await Registration.findOne({
    student: studentId,
    event: eventId,
  });

  if (existingRegistration) {
    if (existingRegistration.status === 'registered') {
      const error = new Error('You are already registered for this event.');
      error.statusCode = 409;
      throw error;
    }
    if (existingRegistration.status === 'attended') {
      const error = new Error('You have already attended this event.');
      error.statusCode = 409;
      throw error;
    }

    // If previously cancelled, check capacity before reactivating
    const activeCount = await Registration.countDocuments({
      event: eventId,
      status: { $in: ['registered', 'attended'] },
    });

    if (activeCount >= event.capacity) {
      const error = new Error('Registration closed: This event has reached its maximum capacity.');
      error.statusCode = 400;
      throw error;
    }

    existingRegistration.status = 'registered';
    existingRegistration.usn = normalizedUsn;
    existingRegistration.registeredAt = new Date();
    await existingRegistration.save();
    return existingRegistration.populate('event');
  }

  if (normalizedUsn) {
    const duplicateUsnReg = await Registration.findOne({
      event: eventId,
      usn: normalizedUsn,
      status: { $in: ['registered', 'attended'] },
    });
    if (duplicateUsnReg) {
      const error = new Error(
        `USN '${normalizedUsn}' is already registered for this event.`
      );
      error.statusCode = 409;
      throw error;
    }
  }

  // 6. Rule: Capacity check
  const activeCount = await Registration.countDocuments({
    event: eventId,
    status: { $in: ['registered', 'attended'] },
  });

  if (activeCount >= event.capacity) {
    const error = new Error('Registration closed: This event has reached its maximum capacity.');
    error.statusCode = 400;
    throw error;
  }

  // 7. Create registration record
  const registration = new Registration({
    student: studentId,
    event: eventId,
    usn: normalizedUsn,
    status: 'registered',
    registeredAt: new Date(),
  });

  await registration.save();
  return registration.populate('event');
};

export const getStudentRegistrations = async (studentId, { status } = {}) => {
  const query = { student: studentId };
  if (status && status !== 'all') {
    query.status = status;
  }

  const [registrations, certificates] = await Promise.all([
    Registration.find(query)
      .populate('event')
      .sort({ registeredAt: -1 })
      .lean(),
    Certificate.find({ student: studentId }).lean(),
  ]);

  const certByRegId = new Map();
  certificates.forEach((c) => {
    if (c.registration) certByRegId.set(c.registration.toString(), c);
  });

  return registrations.map((reg) => ({
    ...reg,
    certificateAvailable: reg.status === 'attended',
    certificate: certByRegId.get(reg._id.toString()) || null,
  }));
};

export const cancelStudentRegistration = async (registrationId, studentId, userRole = 'student') => {
  const registration = await Registration.findById(registrationId).populate('event');
  if (!registration) {
    const error = new Error('Registration record not found');
    error.statusCode = 404;
    throw error;
  }

  if (userRole !== 'admin' && registration.student.toString() !== studentId.toString()) {
    const error = new Error('Unauthorized: You cannot cancel another student registration.');
    error.statusCode = 403;
    throw error;
  }

  if (registration.status === 'cancelled') {
    const error = new Error('Registration is already cancelled.');
    error.statusCode = 400;
    throw error;
  }

  if (registration.status === 'attended') {
    const error = new Error('Cannot cancel a registration that has already been marked as attended.');
    error.statusCode = 400;
    throw error;
  }

  registration.status = 'cancelled';
  await registration.save();

  return registration;
};

export const getEventRegistrationsForAdmin = async (
  eventId,
  { search = '', status = 'all' } = {}
) => {
  const allForEvent = await Registration.find({ event: eventId })
    .populate('student', 'name email usn createdAt')
    .sort({ registeredAt: -1 })
    .lean();

  const summary = {
    total: allForEvent.filter((r) => r.status !== 'cancelled').length,
    attended: allForEvent.filter((r) => r.status === 'attended').length,
    notAttended: allForEvent.filter((r) => r.status === 'registered' || r.status === 'absent').length,
    absent: allForEvent.filter((r) => r.status === 'absent').length,
    cancelled: allForEvent.filter((r) => r.status === 'cancelled').length,
  };

  let filtered = allForEvent;
  if (status && status !== 'all') {
    if (status === 'not_attended') {
      filtered = filtered.filter((r) => r.status === 'registered' || r.status === 'absent');
    } else {
      filtered = filtered.filter((r) => r.status === status);
    }
  }

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    filtered = filtered.filter((r) => {
      const name = r.student?.name?.toLowerCase() || '';
      const email = r.student?.email?.toLowerCase() || '';
      const usn = (r.student?.usn || r.usn || '').toLowerCase();
      return name.includes(term) || email.includes(term) || usn.includes(term);
    });
  }

  const enriched = filtered.map((r) => ({
    ...r,
    resolvedUsn: r.student?.usn || r.usn || '',
    certificateEligible: r.status === 'attended',
  }));

  return { registrations: enriched, summary };
};

export const getAllRegistrationsForAdmin = async ({ limit = 150 } = {}) => {
  const list = await Registration.find()
    .populate('student', 'name email usn')
    .populate('event', 'title eventDate category venue capacity')
    .sort({ registeredAt: -1 })
    .limit(limit)
    .lean();

  return list.map((r) => ({
    ...r,
    resolvedUsn: r.student?.usn || r.usn || '',
    certificateEligible: r.status === 'attended',
  }));
};

export const updateRegistrationStatusByAdmin = async (registrationId, newStatus) => {
  const registration = await Registration.findById(registrationId)
    .populate('student', 'name email usn')
    .populate('event', 'title eventDate organizer capacity');

  if (!registration) {
    const error = new Error('Registration record not found');
    error.statusCode = 404;
    throw error;
  }

  registration.status = newStatus;
  if (!registration.usn && registration.student?.usn) {
    registration.usn = registration.student.usn;
  }
  await registration.save();

  // Automatically issue certificate record when marked Present (attended)
  if (newStatus === 'attended') {
    try {
      await issueCertificateForRegistration(registration._id);
    } catch (e) {
      console.warn('[Certificate] Auto-issue skipped:', e.message);
    }
  }

  return registration;
};
