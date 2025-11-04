import express from 'express';
import multer from 'multer';
import path from 'path';
import { ensureDirs, OUTPUT_DIR, UPLOAD_DIR, ALLOC_JSON, saveJSON } from '../utils/storage.js';
import { parseStudents, parseTeachers, parseRooms } from '../services/parseExcel.js';
import { allocateSeating, allocateTeachers } from '../services/algorithms.js';

ensureDirs();
const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const base = file.fieldname + '-' + Date.now() + ext;
    cb(null, base);
  }
});
const upload = multer({ storage });

router.post('/allocate', upload.fields([
  { name: 'students', maxCount: 1 },
  { name: 'teachers', maxCount: 1 },
  { name: 'rooms', maxCount: 1 },
]), async (req, res) => {
  try {
    const examDate = req.body.examDate || null; // YYYY-MM-DD
    console.log('--- Upload Debug ---');
    console.log('Files received:', Object.keys(req.files || {}));
    console.log('Body fields:', req.body);
    console.log('--------------------');

    const examName = req.body.examName || 'Examination';

    const studentsFile = req.files?.students?.[0]?.path;
    const teachersFile = req.files?.teachers?.[0]?.path;
    const roomsFile = req.files?.rooms?.[0]?.path;

    if (!studentsFile || !teachersFile || !roomsFile) {
      return res.status(400).json({ ok: false, error: 'Missing one or more files: students, teachers, rooms' });
    }

    const students = parseStudents(studentsFile);
    const teachers = parseTeachers(teachersFile);
    const rooms = parseRooms(roomsFile);

    if (students.length === 0) {
      return res.status(400).json({ ok: false, error: 'No valid students parsed from Excel' });
    }
    if (rooms.length === 0) {
      return res.status(400).json({ ok: false, error: 'No valid rooms parsed from Excel' });
    }

    const seating = allocateSeating(students, rooms);
    const talloc = allocateTeachers(teachers, seating.roomAlloc);

    const payload = {
      meta: {
        examName,
        examDate,
        generatedAt: new Date().toISOString(),
      },
      rooms: seating.roomAlloc.map(r => ({
        room: r.room,
        capacity: r.capacity,
        students: r.students
      })),
      leftoverStudents: seating.leftoverStudents,
      invigilation: talloc.assignments,
      remainingTeachers: talloc.remainingTeachers.map(t => ({ id: t.id, name: t.name })),
    };

    saveJSON(ALLOC_JSON, payload);
    return res.json({ ok: true, allocation: payload, outputs: {
      allocationJSON: '/outputs/allocation.json',
      summaryPDF: '/api/report/summary.pdf',
      scheduleICS: '/api/schedule.ics'
    }});
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: 'Allocation failed', details: String(e) });
  }
});

import fs from 'fs';

router.get('/allocations', (req, res) => {
  try {
    const data = (fs.existsSync(ALLOC_JSON)) ? JSON.parse(fs.readFileSync(ALLOC_JSON,'utf-8')) : null;
    if (!data) return res.json({ ok: true, allocation: null });
    return res.json({ ok: true, allocation: data });
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'Unable to read allocation' });
  }
});

export default router;
