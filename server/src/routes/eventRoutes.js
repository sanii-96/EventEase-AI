import express from 'express';
import * as eventController from '../controllers/eventController.js';
import * as registrationController from '../controllers/registrationController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import {
  validateObjectId,
  validateEventPayload,
  validateEventStatus,
} from '../middleware/validate.js';

const router = express.Router();

// Admin-only event image upload
router.post(
  '/upload-image',
  authenticate,
  authorize('admin'),
  eventController.uploadEventImage
);

// Public / Guest / Student Browsing
router.get('/', optionalAuth, eventController.getEvents);
router.get('/:id', validateObjectId('id'), optionalAuth, eventController.getEventById);

// Student registration for an event
router.post(
  '/:id/register',
  authenticate,
  authorize(['student', 'admin']),
  validateObjectId('id'),
  registrationController.registerForEvent
);

// Admin-only event operations
router.post(
  '/',
  authenticate,
  authorize('admin'),
  validateEventPayload,
  eventController.createEvent
);

router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  validateObjectId('id'),
  validateEventPayload,
  eventController.updateEvent
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  validateObjectId('id'),
  validateEventStatus,
  eventController.updateEventStatus
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validateObjectId('id'),
  eventController.deleteEvent
);

export default router;
