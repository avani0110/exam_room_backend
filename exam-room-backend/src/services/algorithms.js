// Seating + Teacher allocation algorithms

function groupByBranch(students) {
  const map = new Map();
  for (const s of students) {
    const key = s.branch;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(s);
  }
  // Shuffle within branch lightly for fairness
  for (const arr of map.values()) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  return map;
}

export function allocateSeating(students, rooms) {
  // Round-robin by branch into each room to mix branches
  const byBranch = groupByBranch(students);
  const branches = Array.from(byBranch.keys());

  const roomAlloc = rooms.map(r => ({
    room: r.room,
    capacity: r.capacity,
    students: []
  }));

  let totalRemaining = students.length;
  let branchIndex = 0;

  for (const room of roomAlloc) {
    while (room.students.length < room.capacity && totalRemaining > 0) {
      // iterate over branches; pick one student from the next non-empty branch
      let tried = 0;
      let picked = null;
      while (tried < branches.length) {
        const branch = branches[branchIndex % branches.length];
        branchIndex++;
        tried++;
        const arr = byBranch.get(branch) || [];
        if (arr.length > 0) {
          picked = arr.shift();
          break;
        }
      }
      if (!picked) break; // all empty
      room.students.push(picked);
      totalRemaining--;
    }
  }

  // Remaining students (if any) couldn't fit
  const leftover = [];
  for (const arr of byBranch.values()) {
    leftover.push(...arr);
  }

  return { roomAlloc, leftoverStudents: leftover };
}

export function allocateTeachers(teachers, roomAlloc) {
  const available = teachers.filter(t => t.available);
  const invigilatorMap = new Map();
  for (const r of roomAlloc) invigilatorMap.set(r.room, []);

  let idx = 0;
  for (const r of roomAlloc) {
    for (let k = 0; k < 2 && available.length > 0; k++) {
      const t = available.shift(); // assign sequentially
      invigilatorMap.get(r.room).push(t);
    }
  }

  const remaining = available; // unassigned teachers
  return {
    assignments: Array.from(invigilatorMap.entries()).map(([room, list]) => ({
      room, invigilators: list
    })),
    remainingTeachers: remaining
  };
}
