import * as aiService from '../services/aiService.js';

export const generateDescription = async (req, res, next) => {
  try {
    const {
      title,
      category,
      eventType,
      targetAudience,
      eventDate,
      venue,
      organizer,
      speakers,
      objectives,
      keyActivities,
      registrationInfo,
      tone,
    } = req.body;

    const description = await aiService.generateEventDescription({
      title,
      category,
      eventType,
      targetAudience,
      eventDate,
      venue,
      organizer,
      speakers,
      objectives,
      keyActivities,
      registrationInfo,
      tone,
    });

    res.status(200).json({
      success: true,
      message: 'Event description successfully generated with Gemini AI.',
      description,
    });
  } catch (error) {
    next(error);
  }
};
