import express from 'express';
import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'url';
import dayjs from 'dayjs';
import { createEvents } from 'ics';
import { OUTPUT_DIR, ALLOC_JSON } from '../utils/storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const router = express.Router();

function readAlloc() {
  if (!fs.existsSync(ALLOC_JSON)) return null;
  return JSON.parse(fs.readFileSync(ALLOC_JSON, 'utf-8'));
}

function makeHeader(doc, title, meta) {
  doc.fontSize(16).text('Institute Name', { align: 'center' });
  doc.fontSize(12).text(title, { align: 'center' });
  if (meta?.examName || meta?.examDate) {
    doc.text(`${meta.examName || ''} ${meta.examDate ? '— ' + meta.examDate : ''}`, { align: 'center' });
  }
  doc.moveDown();
}

router.get('/report/summary.pdf', (req, res) => {
  const alloc = readAlloc();
  if (!alloc) return res.status(404).send('No allocation found. Run /api/allocate first.');

  res.setHeader('Content-Type', 'application/pdf');
  const doc = new PDFDocument({ margin: 36 });
  doc.pipe(res);

  makeHeader(doc, 'Exam Room Allocation — Summary', alloc.meta);

  for (const room of alloc.rooms) {
    doc.fontSize(14).text(`Room: ${room.room} (Capacity: ${room.capacity})`);
    // invigilators
    const inv = (alloc.invigilation.find(x => x.room === room.room)?.invigilators || []).map(t => t.name).join(', ') || '—';
    doc.fontSize(10).text(`Invigilators: ${inv}`);
    doc.moveDown(0.25);
    doc.fontSize(10).text('Students:', { underline: true });
    for (const s of room.students) {
      doc.text(`• ${s.roll} — ${s.name} (${s.branch})`);
    }
    doc.moveDown();
  }

  if (alloc.remainingTeachers?.length) {
    doc.addPage();
    doc.fontSize(14).text('Remaining Teachers (Other Tasks):');
    for (const t of alloc.remainingTeachers) {
      doc.text(`• ${t.name}${t.id ? ' ['+t.id+']' : ''}`);
    }
  }

  doc.end();
});

router.get('/report/room/:roomId.pdf', (req, res) => {
  const alloc = readAlloc();
  if (!alloc) return res.status(404).send('No allocation found.');

  const roomId = req.params.roomId;
  const room = alloc.rooms.find(r => String(r.room) === String(roomId));
  if (!room) return res.status(404).send('Room not found in allocation.');

  res.setHeader('Content-Type', 'application/pdf');
  const doc = new PDFDocument({ margin: 36 });
  doc.pipe(res);

  makeHeader(doc, `Room Sheet — ${room.room}`, alloc.meta);

  const inv = (alloc.invigilation.find(x => x.room === room.room)?.invigilators || []).map(t => t.name).join(', ') || '—';
  doc.fontSize(12).text(`Invigilators: ${inv}`);
  doc.moveDown(0.5);
  doc.fontSize(12).text('Students List', { underline: true });
  doc.moveDown(0.25);
  doc.fontSize(10);
  for (const s of room.students) {
    doc.text(`• ${s.roll} — ${s.name} (${s.branch})`);
  }
  doc.end();
});

router.get('/schedule.ics', (req, res) => {
  const alloc = readAlloc();
  if (!alloc) return res.status(404).send('No allocation found.');

  // If examDate present, create events for that day; otherwise use today
  const date = alloc.meta?.examDate ? dayjs(alloc.meta.examDate) : dayjs();
  const events = [];
  for (const inv of alloc.invigilation) {
    const names = inv.invigilators.map(t => t.name).join(', ');
    events.push({
      title: `${alloc.meta?.examName || 'Exam'} — Invigilation (${inv.room})`,
      start: [date.year(), date.month()+1, date.date(), 9, 0],
      end:   [date.year(), date.month()+1, date.date(), 12, 0],
      description: `Invigilation duty in room ${inv.room} for ${alloc.meta?.examName || 'Exam'}. Invigilators: ${names}`,
      location: `Room ${inv.room}`
    });
  }
  // other tasks for remaining teachers
  if (alloc.remainingTeachers?.length) {
    const names = alloc.remainingTeachers.map(t => t.name).join(', ');
    events.push({
      title: `${alloc.meta?.examName || 'Exam'} — Evaluation/Other Tasks`,
      start: [date.year(), date.month()+1, date.date(), 13, 0],
      end:   [date.year(), date.month()+1, date.date(), 17, 0],
      description: `Teachers assigned to evaluation/other tasks: ${names}`,
      location: `Department`
    });
  }

  const { error, value } = createEvents(events);
  if (error) return res.status(500).send('Failed to generate calendar');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="schedule.ics"');
  res.send(value);
});

export default router;
