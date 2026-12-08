import * as registrationService from '../services/registrationService.js';

export const registerForEvent = async (req, res, next) => {
  try {
    const { id: eventId } = req.params;
    const studentId = req.user._id;

    const registration = await registrationService.registerStudentForEvent(studentId, eventId);

    res.status(201).json({
      success: true,
      message: 'Registration confirmed! See you at the event.',
      registration,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyRegistrations = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const { status } = req.query;

    const registrations = await registrationService.getStudentRegistrations(studentId, { status });

    res.status(200).json({
      success: true,
      count: registrations.length,
      registrations,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelRegistration = async (req, res, next) => {
  try {
    const { id: registrationId } = req.params;
    const studentId = req.user._id;
    const userRole = req.user.role;

    const registration = await registrationService.cancelStudentRegistration(
      registrationId,
      studentId,
      userRole
    );

    res.status(200).json({
      success: true,
      message: 'Registration successfully cancelled.',
      registration,
    });
  } catch (error) {
    next(error);
  }
};

export const getEventRegistrations = async (req, res, next) => {
  try {
    const { id: eventId } = req.params;
    const { search, status } = req.query;

    const { registrations, summary } = await registrationService.getEventRegistrationsForAdmin(eventId, {
      search,
      status,
    });

    res.status(200).json({
      success: true,
      count: registrations.length,
      summary,
      registrations,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllRegistrations = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit || '100', 10);
    const registrations = await registrationService.getAllRegistrationsForAdmin({ limit });

    res.status(200).json({
      success: true,
      count: registrations.length,
      registrations,
    });
  } catch (error) {
    next(error);
  }
};

export const updateRegistrationStatus = async (req, res, next) => {
  try {
    const { id: registrationId } = req.params;
    const { status } = req.body;

    const registration = await registrationService.updateRegistrationStatusByAdmin(
      registrationId,
      status
    );

    res.status(200).json({
      success: true,
      message: `Registration status updated to '${status}'.`,
      registration,
    });
  } catch (error) {
    next(error);
  }
};
