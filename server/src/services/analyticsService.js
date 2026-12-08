import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';

export const getOverviewAnalytics = async () => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const [
    totalEvents,
    publishedEvents,
    upcomingEvents,
    completedEvents,
    activeRegistrations,
    attendedRegistrations,
    absentRegistrations,
    totalStudents,
    recentEvents,
  ] = await Promise.all([
    Event.countDocuments(),
    Event.countDocuments({ status: 'published' }),
    Event.countDocuments({ status: 'published', eventDate: { $gte: now } }),
    Event.countDocuments({ status: 'published', eventDate: { $lt: now } }),
    Registration.countDocuments({ status: { $in: ['registered', 'attended', 'absent'] } }),
    Registration.countDocuments({ status: 'attended' }),
    Registration.countDocuments({ status: 'absent' }),
    User.countDocuments({ role: 'student' }),
    Event.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const attendanceRate =
    activeRegistrations > 0
      ? Math.round((attendedRegistrations / activeRegistrations) * 100)
      : 0;

  return {
    totalEvents,
    publishedEvents,
    upcomingEvents,
    completedEvents,
    activeRegistrations,
    attendedRegistrations,
    absentRegistrations,
    totalStudents,
    attendanceRate,
    recentEvents,
  };
};

export const getRegistrationTrends = async () => {
  // Aggregate registrations over the past 30 days or by calendar month
  const past30Days = new Date();
  past30Days.setDate(past30Days.getDate() - 30);
  past30Days.setHours(0, 0, 0, 0);

  const dailyTrends = await Registration.aggregate([
    {
      $match: {
        registeredAt: { $gte: past30Days },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$registeredAt' },
        },
        registrations: { $sum: 1 },
        attended: {
          $sum: { $cond: [{ $eq: ['$status', 'attended'] }, 1, 0] },
        },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // If there are few recent registrations, also group by month to give full chart context
  const monthlyTrends = await Registration.aggregate([
    {
      $group: {
        _id: {
          $dateToString: { format: '%b %Y', date: '$registeredAt' },
        },
        registrations: { $sum: 1 },
        attended: {
          $sum: { $cond: [{ $eq: ['$status', 'attended'] }, 1, 0] },
        },
      },
    },
    { $limit: 12 },
  ]);

  return {
    dailyTrends: dailyTrends.map((d) => ({
      date: d._id,
      registrations: d.registrations,
      attended: d.attended,
    })),
    monthlyTrends: monthlyTrends.map((m) => ({
      month: m._id,
      registrations: m.registrations,
      attended: m.attended,
    })),
  };
};

export const getCategoryDistribution = async () => {
  const categoryStats = await Event.aggregate([
    {
      $group: {
        _id: '$category',
        eventCount: { $sum: 1 },
        totalCapacity: { $sum: '$capacity' },
      },
    },
    {
      $sort: { eventCount: -1 },
    },
  ]);

  // Registration distribution by category
  const registrationByCategory = await Registration.aggregate([
    {
      $match: {
        status: { $in: ['registered', 'attended'] },
      },
    },
    {
      $lookup: {
        from: 'events',
        localField: 'event',
        foreignField: '_id',
        as: 'eventData',
      },
    },
    {
      $unwind: '$eventData',
    },
    {
      $group: {
        _id: '$eventData.category',
        registrations: { $sum: 1 },
      },
    },
    {
      $sort: { registrations: -1 },
    },
  ]);

  const regMap = {};
  registrationByCategory.forEach((r) => {
    regMap[r._id] = r.registrations;
  });

  const categories = categoryStats.map((c) => ({
    name: c._id || 'Uncategorized',
    events: c.eventCount,
    capacity: c.totalCapacity,
    registrations: regMap[c._id] || 0,
  }));

  return categories;
};
