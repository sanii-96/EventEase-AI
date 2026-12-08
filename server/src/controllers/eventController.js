import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import * as eventService from '../services/eventService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '../../uploads');

export const uploadEventImage = async (req, res, next) => {
  try {
    const { imageData, fileName = 'banner.png' } = req.body;
    if (!imageData || typeof imageData !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Image data is required.',
      });
    }

    const match = imageData.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image format. Please upload a PNG, JPG, WEBP, or GIF image.',
      });
    }

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');

    if (buffer.length > 3 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'Image file size must be 3MB or smaller.',
      });
    }

    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const safeBase = path
      .basename(fileName, path.extname(fileName))
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 30) || 'event';
    const uniqueName = `${safeBase}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    const targetPath = path.join(uploadsDir, uniqueName);

    fs.writeFileSync(targetPath, buffer);

    res.status(201).json({
      success: true,
      message: 'Event banner uploaded successfully.',
      imageUrl: `/uploads/${uniqueName}`,
    });
  } catch (error) {
    next(error);
  }
};

export const getEvents = async (req, res, next) => {
  try {
    const {
      page,
      limit,
      search,
      category,
      status,
      dateFilter,
      sort,
    } = req.query;

    const userRole = req.user?.role || 'student';

    const result = await eventService.listEvents({
      page,
      limit,
      search,
      category,
      status,
      dateFilter,
      sort,
      userRole,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role || 'student';

    const event = await eventService.getEventDetails(id, { userRole });

    res.status(200).json({
      success: true,
      event,
    });
  } catch (error) {
    next(error);
  }
};

export const createEvent = async (req, res, next) => {
  try {
    const newEvent = await eventService.createNewEvent(req.body, req.user._id);

    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      event: newEvent,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updated = await eventService.updateEventById(id, req.body);

    res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      event: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEventStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updated = await eventService.changeEventStatus(id, status);

    res.status(200).json({
      success: true,
      message: `Event status updated to '${status}'.`,
      event: updated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await eventService.deleteEventById(id);

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
