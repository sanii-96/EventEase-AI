import express from 'express';
import * as registrationController from '../controllers/registrationController.js';
import * as certificateController from '../controllers/certificateController.js';
import { authenticate } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validate.js';

const router = express.Router();

// Get current student's registrations
router.get('/my', authenticate, registrationController.getMyRegistrations);

// Certificate endpoints (only for attended registrations)
router.get('/:id/certificate', authenticate, validateObjectId('id'), certificateController.getCertificate);
router.get('/:id/certificate/pdf', authenticate, validateObjectId('id'), certificateController.downloadCertificatePdf);

// Cancel a registration
router.delete('/:id', authenticate, validateObjectId('id'), registrationController.cancelRegistration);

export default router;
