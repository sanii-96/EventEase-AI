import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from '../src/models/User.js';
import { Event } from '../src/models/Event.js';
import { Registration } from '../src/models/Registration.js';
import { config } from '../src/config/env.js';

dotenv.config();

const seedData = async () => {
  const uri = process.env.MONGODB_URI || config.MONGODB_URI;
  console.log(`[Seed] Connecting to MongoDB: ${uri}`);

  try {
    await mongoose.connect(uri);
    console.log('[Seed] Connected to MongoDB.');

    // Clear existing records
    await Promise.all([
      User.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({}),
    ]);
    console.log('[Seed] Cleared existing Users, Events, and Registrations.');

    // 1. Create Administrator
    const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
    const admin = await User.create({
      name: 'Prof. Vikram Sharma (Convener)',
      email: 'admin@eventease.edu',
      passwordHash: adminPasswordHash,
      role: 'admin',
    });
    console.log(`[Seed] Admin created: ${admin.email} / Admin@123`);

    // 2. Create Sample Students
    const studentPasswordHash = await bcrypt.hash('Student@123', 10);
    const students = await User.create([
      {
        name: 'Aarav Patel',
        email: 'aarav@eventease.edu',
        usn: '1MS22CS001',
        passwordHash: studentPasswordHash,
        role: 'student',
      },
      {
        name: 'Diya Sengupta',
        email: 'diya@eventease.edu',
        usn: '1MS22CS002',
        passwordHash: studentPasswordHash,
        role: 'student',
      },
      {
        name: 'Rohan Verma',
        email: 'rohan@eventease.edu',
        usn: '1MS22IS014',
        passwordHash: studentPasswordHash,
        role: 'student',
      },
      {
        name: 'Ananya Iyer',
        email: 'ananya@eventease.edu',
        usn: '1MS22EC027',
        passwordHash: studentPasswordHash,
        role: 'student',
      },
      {
        name: 'Kabir Khan',
        email: 'kabir@eventease.edu',
        usn: '1MS22CS042',
        passwordHash: studentPasswordHash,
        role: 'student',
      },
    ]);
    console.log(`[Seed] Created ${students.length} sample student accounts (Password: Student@123).`);

    // 3. Create Sample Events
    const today = new Date();
    const inDays = (d) => {
      const date = new Date(today);
      date.setDate(date.getDate() + d);
      return date;
    };

    const events = await Event.create([
      {
        title: 'HackCampus 2026: 24-Hour National Hackathon',
        description:
          'Join the most anticipated coding marathon of the year! Bring your laptop, collaborate in teams of 2 to 4, and build cutting-edge solutions in AI, Web3, FinTech, and Smart Healthcare. Free food, mentor sessions, mentorship from top industry engineers, and cash prizes worth ₹1,50,000 await the winners.',
        category: 'Hackathon',
        eventDate: inDays(14),
        startTime: '09:00 AM',
        endTime: '09:00 AM (Next Day)',
        venue: 'Main Campus Tech Park, Central Computing Labs',
        organizer: 'Department of Computer Science & ACM Student Chapter',
        imageUrl: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=80',
        capacity: 120,
        status: 'published',
        createdBy: admin._id,
      },
      {
        title: 'Generative AI & LLM Systems Hands-on Bootcamp',
        description:
          'A comprehensive full-day workshop diving into building production-ready AI applications. Learn prompt engineering, function calling, agentic workflows, embeddings, and API integration using Google Gemini and modern JavaScript. Hands-on coding with live mentor guidance.',
        category: 'Workshop',
        eventDate: inDays(7),
        startTime: '10:00 AM',
        endTime: '04:30 PM',
        venue: 'Auditorium Block B, Seminar Hall 2',
        organizer: 'AI & Data Science Student Council',
        imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
        capacity: 80,
        status: 'published',
        createdBy: admin._id,
      },
      {
        title: 'Future of Cloud & Distributed Systems',
        description:
          'A distinguished guest lecture featuring Principal Architects from leading tech firms. Topics include microservice patterns, container orchestration at scale, resilient distributed databases, and modern cloud deployment best practices followed by an interactive Q&A session.',
        category: 'Seminar',
        eventDate: inDays(21),
        startTime: '02:00 PM',
        endTime: '05:00 PM',
        venue: 'Sir MV Memorial Auditorium',
        organizer: 'Dean of Research & Industry Relations',
        imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80',
        capacity: 250,
        status: 'published',
        createdBy: admin._id,
      },
      {
        title: 'Rhythm & Echoes: Annual Inter-College Cultural Fest',
        description:
          'Celebrate the spirit of music, dance, theater, and arts! Competitions include Battle of the Bands, Solo Classical Singing, Street Play (Nukkad Natak), Western Dance Battles, and an electrifying celebrity DJ night to wrap up the festival.',
        category: 'Cultural',
        eventDate: inDays(30),
        startTime: '04:00 PM',
        endTime: '10:30 PM',
        venue: 'Open Air Amphitheatre',
        organizer: 'College Cultural Committee',
        imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=80',
        capacity: 500,
        status: 'published',
        createdBy: admin._id,
      },
      {
        title: 'Inter-Department Badminton Championship 2026',
        description:
          'Smash your way to glory! Men and women singles and doubles knockout tournaments. Trophies, medals, and college sports credit points for all department participants. Bring your racquets and college sports kits.',
        category: 'Sports',
        eventDate: inDays(10),
        startTime: '08:30 AM',
        endTime: '06:00 PM',
        venue: 'Indoor Sports Complex, Court 1 & 2',
        organizer: 'Department of Physical Education',
        imageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80',
        capacity: 40,
        status: 'published',
        createdBy: admin._id,
      },
      {
        title: 'CyberShield: Ethical Hacking & Web CTF',
        description:
          'Test your offensive and defensive cybersecurity skills in a simulated capture-the-flag arena. Challenges include reverse engineering, web exploitation, binary exploitation, and cryptography.',
        category: 'Technical',
        eventDate: inDays(18),
        startTime: '11:00 AM',
        endTime: '05:00 PM',
        venue: 'Advanced Network Security Lab 304',
        organizer: 'Cybersecurity Club (InfoSec Circle)',
        imageUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
        capacity: 50,
        status: 'published',
        createdBy: admin._id,
      },
      {
        title: 'Autonomous Drone & Robotics Expo (Draft)',
        description:
          'Internal planning exhibition for student robotics projects. Hardware showcase and flight telemetry demos in the football stadium.',
        category: 'Technical',
        eventDate: inDays(45),
        startTime: '01:00 PM',
        endTime: '05:00 PM',
        venue: 'Robotics Center of Excellence',
        organizer: 'Robotics & Automation Club',
        imageUrl: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=80',
        capacity: 60,
        status: 'draft',
        createdBy: admin._id,
      },
    ]);
    console.log(`[Seed] Created ${events.length} realistic events across categories.`);

    // 4. Create Sample Registrations
    const registrations = await Registration.create([
      {
        student: students[0]._id, // Aarav
        event: events[0]._id, // Hackathon
        usn: students[0].usn,
        status: 'registered',
        registeredAt: inDays(-2),
      },
      {
        student: students[1]._id, // Diya
        event: events[0]._id, // Hackathon
        usn: students[1].usn,
        status: 'registered',
        registeredAt: inDays(-1),
      },
      {
        student: students[2]._id, // Rohan
        event: events[0]._id, // Hackathon
        usn: students[2].usn,
        status: 'registered',
        registeredAt: new Date(),
      },
      {
        student: students[0]._id, // Aarav
        event: events[1]._id, // AI Bootcamp
        usn: students[0].usn,
        status: 'registered',
        registeredAt: inDays(-3),
      },
      {
        student: students[3]._id, // Ananya
        event: events[1]._id, // AI Bootcamp
        usn: students[3].usn,
        status: 'registered',
        registeredAt: inDays(-1),
      },
      {
        student: students[1]._id, // Diya
        event: events[3]._id, // Cultural Fest
        usn: students[1].usn,
        status: 'registered',
        registeredAt: inDays(-4),
      },
      {
        student: students[4]._id, // Kabir
        event: events[4]._id, // Badminton
        usn: students[4].usn,
        status: 'attended',
        registeredAt: inDays(-5),
      },
      {
        student: students[2]._id, // Rohan
        event: events[4]._id, // Badminton
        usn: students[2].usn,
        status: 'registered',
        registeredAt: inDays(-2),
      },
    ]);
    console.log(`[Seed] Created ${registrations.length} initial registrations.`);

    console.log('\n=============================================================');
    console.log('  Database Seeding Completed Successfully!                   ');
    console.log('=============================================================');
    console.log('  Admin Account:');
    console.log('    Email:    admin@eventease.edu');
    console.log('    Password: Admin@123');
    console.log('    Role:     admin');
    console.log('\n  Student Accounts:');
    console.log('    Email:    aarav@eventease.edu  (Password: Student@123)');
    console.log('    Email:    diya@eventease.edu   (Password: Student@123)');
    console.log('    Email:    rohan@eventease.edu  (Password: Student@123)');
    console.log('=============================================================\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error seeding database:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedData();
