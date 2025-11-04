# Examination Room Allocation & Invigilation Management — Backend

A minimal Express backend that:
- accepts **Students.xlsx**, **Teachers.xlsx**, **Rooms.xlsx**
- runs seating + invigilation allocation
- generates **PDF reports** (summary + per-room)
- creates a **.ics calendar** for teacher duties
- exposes JSON APIs for your frontend

> Default CORS: allows all origins. Change in `src/server.js` if needed.

## Quick Start
```bash
cd exam-room-backend
cp .env.example .env
npm install
npm start
```
Server defaults to `http://localhost:4000`

## Expected Excel Columns
### Students.xlsx (first sheet)
- RollNumber | Roll No | Roll | USN
- Name | StudentName
- Branch | Dept | Department

### Teachers.xlsx (first sheet)
- TeacherID | ID (optional)
- Name
- Availability (Yes/No) — if missing, all are considered available

### Rooms.xlsx (first sheet)
- Room | RoomNumber | Room No
- Capacity | Seats

## Key Endpoints
- `GET  /api/health`
- `POST /api/auth/login` — body `{ "username": "...", "password": "..." }`
- `POST /api/allocate` — `multipart/form-data` with fields:
  - `students` (file), `teachers` (file), `rooms` (file)
  - optional fields: `examDate` (YYYY-MM-DD), `examName` (string)
- `GET  /api/allocations` — latest allocation JSON
- `GET  /api/report/summary.pdf` — overall PDF
- `GET  /api/report/room/:roomId.pdf` — per-room PDF
- `GET  /api/schedule.ics` — calendar file for teacher duties

Generated files are placed in `outputs/`.
