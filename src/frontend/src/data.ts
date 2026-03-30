import type { BreakdownReport, Machine, PMSchedule, User } from "./types";

export const USERS: User[] = [
  {
    id: "u1",
    username: "admin",
    password: "admin123",
    name: "Admin User",
    role: "admin",
  },
  {
    id: "u2",
    username: "john",
    password: "tech123",
    name: "John Smith",
    role: "technician",
  },
  {
    id: "u3",
    username: "mary",
    password: "tech123",
    name: "Mary Johnson",
    role: "technician",
  },
  {
    id: "u4",
    username: "ali",
    password: "prod123",
    name: "Ali Hassan",
    role: "production",
  },
];

const now = Date.now();
const day = 86400000;

export const INITIAL_MACHINES: Machine[] = [
  {
    id: "m1",
    name: "CNC Machine 1",
    isCritical: true,
    createdAt: now - 30 * day,
  },
  {
    id: "m2",
    name: "Hydraulic Press",
    isCritical: true,
    createdAt: now - 60 * day,
  },
  {
    id: "m3",
    name: "Conveyor Belt A",
    isCritical: false,
    createdAt: now - 45 * day,
  },
  {
    id: "m4",
    name: "Air Compressor",
    isCritical: true,
    createdAt: now - 90 * day,
  },
  {
    id: "m5",
    name: "Cooling Tower",
    isCritical: false,
    createdAt: now - 20 * day,
  },
  {
    id: "m6",
    name: "Generator Unit 1",
    isCritical: true,
    createdAt: now - 120 * day,
  },
];

export const INITIAL_PM_SCHEDULES: PMSchedule[] = [
  {
    id: "pm1",
    machineId: "m1",
    frequency: "monthly",
    assignedTechnicianId: "u2",
    dueDate: now - 2 * day,
    status: "pending",
  },
  {
    id: "pm2",
    machineId: "m2",
    frequency: "weekly",
    assignedTechnicianId: "u3",
    dueDate: now - 5 * day,
    status: "pending",
  },
  {
    id: "pm3",
    machineId: "m3",
    frequency: "daily",
    assignedTechnicianId: "u2",
    dueDate: now + 1 * day,
    status: "accepted",
    acceptedAt: now - 3 * day,
  },
  {
    id: "pm4",
    machineId: "m4",
    frequency: "quarterly",
    assignedTechnicianId: "u3",
    dueDate: now + 5 * day,
    status: "pending",
  },
  {
    id: "pm5",
    machineId: "m5",
    frequency: "yearly",
    assignedTechnicianId: "u2",
    dueDate: now + 30 * day,
    status: "pending",
  },
  {
    id: "pm6",
    machineId: "m6",
    frequency: "monthly",
    assignedTechnicianId: "u3",
    dueDate: now,
    status: "accepted",
    acceptedAt: now - 1 * day,
  },
  {
    id: "pm7",
    machineId: "m1",
    frequency: "weekly",
    assignedTechnicianId: "u2",
    dueDate: now - 10 * day,
    status: "completed",
    acceptedAt: now - 12 * day,
    completedAt: now - day,
  },
  {
    id: "pm8",
    machineId: "m2",
    frequency: "monthly",
    assignedTechnicianId: "u3",
    dueDate: now - 3 * day,
    status: "completed",
    acceptedAt: now - 4 * day,
    completedAt: now - 2 * day,
  },
];

const todayStart = new Date();
todayStart.setHours(8, 0, 0, 0);
const t = todayStart.getTime();

export const INITIAL_BREAKDOWNS: BreakdownReport[] = [
  {
    id: "b1",
    machineId: "m1",
    reportedByUserId: "u4",
    intimationTime: now - 7 * day,
    attendingTime: now - 7 * day + 30 * 60000,
    finishTime: now - 7 * day + 150 * 60000,
    problem: "Spindle vibration",
    correctiveAction: "Replaced bearing",
    status: "closed",
    attendedByUserId: "u2",
    description: "Abnormal vibration reported",
  },
  {
    id: "b2",
    machineId: "m2",
    reportedByUserId: "u4",
    intimationTime: now - 14 * day,
    attendingTime: now - 14 * day + 45 * 60000,
    finishTime: now - 14 * day + 200 * 60000,
    problem: "Oil leak",
    correctiveAction: "Replaced seal",
    status: "closed",
    attendedByUserId: "u3",
    description: "Oil leaking from cylinder",
  },
  {
    id: "b3",
    machineId: "m4",
    reportedByUserId: "u4",
    intimationTime: now - 3 * day,
    attendingTime: now - 3 * day + 20 * 60000,
    finishTime: now - 3 * day + 80 * 60000,
    problem: "Pressure drop",
    correctiveAction: "Tightened fittings",
    status: "closed",
    attendedByUserId: "u2",
    description: "Low pressure alarm",
  },
  {
    id: "b4",
    machineId: "m6",
    reportedByUserId: "u4",
    intimationTime: now - 21 * day,
    attendingTime: now - 21 * day + 15 * 60000,
    finishTime: now - 21 * day + 120 * 60000,
    problem: "Fuel system fault",
    correctiveAction: "Cleaned fuel filter",
    status: "closed",
    attendedByUserId: "u3",
    description: "Generator failed to start",
  },
  {
    id: "b5",
    machineId: "m3",
    reportedByUserId: "u4",
    intimationTime: now - 2 * day,
    attendingTime: now - 2 * day + 10 * 60000,
    status: "attending",
    attendedByUserId: "u2",
    description: "Belt slipping",
  },
  {
    id: "b6",
    machineId: "m5",
    reportedByUserId: "u4",
    intimationTime: now - 1 * day,
    status: "open",
    description: "Cooling fan not working",
  },
  {
    id: "b7",
    machineId: "m1",
    reportedByUserId: "u4",
    intimationTime: now - 4 * day,
    attendingTime: now - 4 * day + 25 * 60000,
    finishTime: now - 4 * day + 100 * 60000,
    problem: "Tool changer jammed",
    correctiveAction: "Lubricated mechanism",
    status: "closed",
    attendedByUserId: "u2",
    description: "Tool change cycle stuck",
  },
  {
    id: "b8",
    machineId: "m2",
    reportedByUserId: "u4",
    intimationTime: now - 10 * day,
    attendingTime: now - 10 * day + 35 * 60000,
    finishTime: now - 10 * day + 180 * 60000,
    problem: "Hydraulic pump failure",
    correctiveAction: "Replaced pump",
    status: "closed",
    attendedByUserId: "u3",
    description: "No hydraulic pressure",
  },
  // Today's breakdowns for daily report
  {
    id: "b9",
    machineId: "m4",
    reportedByUserId: "u4",
    intimationTime: t + 1 * 3600000,
    attendingTime: t + 1.5 * 3600000,
    finishTime: t + 3 * 3600000,
    problem: "Motor overheating",
    correctiveAction: "Cleaned cooling vents",
    status: "closed",
    attendedByUserId: "u2",
    description: "High temp alarm",
  },
  {
    id: "b10",
    machineId: "m6",
    reportedByUserId: "u4",
    intimationTime: t + 2 * 3600000,
    attendingTime: t + 2.5 * 3600000,
    finishTime: t + 4 * 3600000,
    problem: "Battery weak",
    correctiveAction: "Replaced battery",
    status: "closed",
    attendedByUserId: "u3",
    description: "Startup delay",
  },
];

function load<T>(key: string, initial: T[]): T[] {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : initial;
  } catch {
    return initial;
  }
}

export function loadMachines(): Machine[] {
  return load("cmms_machines", INITIAL_MACHINES);
}
export function loadPMs(): PMSchedule[] {
  return load("cmms_pms", INITIAL_PM_SCHEDULES);
}
export function loadBreakdowns(): BreakdownReport[] {
  return load("cmms_breakdowns", INITIAL_BREAKDOWNS);
}

export function saveMachines(data: Machine[]) {
  localStorage.setItem("cmms_machines", JSON.stringify(data));
}
export function savePMs(data: PMSchedule[]) {
  localStorage.setItem("cmms_pms", JSON.stringify(data));
}
export function saveBreakdowns(data: BreakdownReport[]) {
  localStorage.setItem("cmms_breakdowns", JSON.stringify(data));
}

export function calcMTTR(b: BreakdownReport): number | null {
  if (!b.finishTime) return null;
  return Math.round((b.finishTime - b.intimationTime) / 60000);
}

export function calcMTBF(
  machineId: string,
  breakdowns: BreakdownReport[],
): number | null {
  const closed = breakdowns
    .filter(
      (b) => b.machineId === machineId && b.status === "closed" && b.finishTime,
    )
    .sort((a, b) => a.intimationTime - b.intimationTime);
  if (closed.length < 2) return null;
  let totalGap = 0;
  for (let i = 1; i < closed.length; i++) {
    totalGap += closed[i].intimationTime - closed[i - 1].finishTime!;
  }
  return Math.round((totalGap / (closed.length - 1) / 3600000) * 10) / 10;
}
