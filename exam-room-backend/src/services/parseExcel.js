// services/parseExcel.js
import xlsx from "xlsx";

/**
 * Helper: Reads the first sheet of the Excel file and returns JSON rows
 */
function readSheet(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Automatically pick the first sheet
  const rawData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);
  return rawData;
}

/**
 * Normalize a key: trim, lowercase, and remove spaces for easy comparison
 */
function normalizeKey(str = "") {
  return str.toString().trim().toLowerCase().replace(/\s+/g, "");
}

/**
 * Parse Students file
 * Works with columns like:
 * Roll / Roll No / StudentID
 * Name / Full Name
 * Branch / Department / Dept
 */
export function parseStudents(filePath) {
  const data = readSheet(filePath);

  return data
    .map((row) => {
      const keys = Object.keys(row).reduce((obj, k) => {
        obj[normalizeKey(k)] = row[k];
        return obj;
      }, {});

      return {
        roll:
          keys["roll"] ||
          keys["rollno"] ||
          keys["rollnumber"] ||
          keys["studentid"] ||
          keys["student_id"] ||
          "",
        name: keys["name"] || keys["fullname"] || keys["studentname"] || "",
        branch:
          keys["branch"] ||
          keys["department"] ||
          keys["dept"] ||
          keys["stream"] ||
          "",
      };
    })
    .filter((s) => s.roll && s.name);
}

/**
 * Parse Teachers file
 * Works with columns like:
 * Teacher ID / ID / T_ID / Faculty Code
 * Name / Teacher Name
 * Available (Yes/No)
 */
export function parseTeachers(filePath) {
  const data = readSheet(filePath);

  return data
    .map((row) => {
      const keys = Object.keys(row).reduce((obj, k) => {
        obj[normalizeKey(k)] = row[k];
        return obj;
      }, {});

      return {
        id:
          keys["id"] ||
          keys["teacherid"] ||
          keys["t_id"] ||
          keys["facultyid"] ||
          keys["facultycode"] ||
          "",
        name: keys["name"] || keys["teachername"] || keys["facultyname"] || "",
        available: keys["available"]
          ? keys["available"].toString().toLowerCase() !== "no"
          : true,
      };
    })
    .filter((t) => t.id && t.name);
}

/**
 * Parse Rooms file
 * Works with columns like:
 * Room / Room No / Room Number / Room ID
 * Capacity / Seats / Strength
 */
export function parseRooms(filePath) {
  const data = readSheet(filePath);

  return data
    .map((row) => {
      const keys = Object.keys(row).reduce((obj, k) => {
        obj[normalizeKey(k)] = row[k];
        return obj;
      }, {});

      return {
        room:
          keys["room"] ||
          keys["roomno"] ||
          keys["roomnumber"] ||
          keys["roomid"] ||
          keys["room_name"] ||
          "",
        capacity: parseInt(
          keys["capacity"] || keys["seats"] || keys["strength"] || 0,
          10
        ),
      };
    })
    .filter((r) => r.room && r.capacity > 0);
}

