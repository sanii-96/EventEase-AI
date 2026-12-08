import crypto from 'crypto';
import { Certificate } from '../models/Certificate.js';
import { Registration } from '../models/Registration.js';
import { generateCertificatePdfBuffer } from '../utils/pdfGenerator.js';

export const issueCertificateForRegistration = async (registrationId) => {
  const registration = await Registration.findById(registrationId)
    .populate('student', 'name email usn')
    .populate('event', 'title eventDate organizer');

  if (!registration) {
    const err = new Error('Registration record not found.');
    err.statusCode = 404;
    throw err;
  }

  if (registration.status !== 'attended') {
    const err = new Error(
      'Certificate is only available for students marked as Present (Attended) for this event.'
    );
    err.statusCode = 403;
    throw err;
  }

  if (!registration.student || !registration.event) {
    const err = new Error('Associated student or event record is missing.');
    err.statusCode = 404;
    throw err;
  }

  // Return existing certificate to prevent duplicates
  const existing = await Certificate.findOne({
    student: registration.student._id,
    event: registration.event._id,
  });

  if (existing) {
    return existing;
  }

  const shortHash = crypto.randomBytes(4).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  const certificateId = `EE-${year}-${shortHash}`;

  const cert = await Certificate.create({
    certificateId,
    student: registration.student._id,
    event: registration.event._id,
    registration: registration._id,
    studentName: registration.student.name,
    usn: registration.student.usn || registration.usn || '',
    eventName: registration.event.title,
    eventDate: registration.event.eventDate,
    organizer: registration.event.organizer || 'EventEase AI Campus',
    issuedAt: new Date(),
  });

  return cert;
};

export const getCertificateForUser = async (registrationId, requesterId, requesterRole) => {
  const registration = await Registration.findById(registrationId);
  if (!registration) {
    const err = new Error('Registration record not found.');
    err.statusCode = 404;
    throw err;
  }

  if (
    requesterRole !== 'admin' &&
    registration.student.toString() !== requesterId.toString()
  ) {
    const err = new Error('Unauthorized: You cannot access another student’s certificate.');
    err.statusCode = 403;
    throw err;
  }

  return issueCertificateForRegistration(registrationId);
};

export const buildCertificatePdf = async (registrationId, requesterId, requesterRole) => {
  const cert = await getCertificateForUser(registrationId, requesterId, requesterRole);
  const pdfBuffer = generateCertificatePdfBuffer({
    certificateId: cert.certificateId,
    studentName: cert.studentName,
    usn: cert.usn,
    eventName: cert.eventName,
    eventDate: cert.eventDate,
    issuedAt: cert.issuedAt,
    organizer: cert.organizer,
  });
  return { cert, pdfBuffer };
};
