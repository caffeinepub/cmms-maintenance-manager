# CMMS - Maintenance Management System

## Current State
New project. No existing application files.

## Requested Changes (Diff)

### Add
- Role-based authentication: Admin, Production, Technician
- Machine Master: list of machines with name and critical/non-critical flag
- PM Schedule module: machine, frequency, assigned technician, due date, status, accept/complete flow
- Breakdown module: reported by Production (intimation time auto-stamped), accepted by Technician (attending time stamped), closed with problem + corrective action + finish time
- MTTR auto-calculated per breakdown record (finish - intimation)
- MTBF auto-calculated per machine from historical breakdown data
- Monthly MTTR/MTBF report page: overall and per-machine
- Daily Technician Report page: all technicians' work (breakdowns + PMs) for selected date in one table
- Notification/alert system: due date alerts for PM, pending alerts for open tasks

### Modify
N/A

### Remove
N/A

## Implementation Plan

### Backend (Motoko)
1. User profiles with roles: admin, production, technician
2. Machine type: id, name, isCritical, createdAt
3. PMSchedule type: id, machineId, frequency, assignedTechnicianId, dueDate, status (pending/accepted/completed), acceptedAt, completedAt
4. BreakdownReport type: id, machineId, reportedByUserId, intimationTime, attendingTime (set when technician accepts), finishTime, problem, correctiveAction, status (open/attending/closed), attendedByUserId
5. MTTR calculation function: finishTime - intimationTime per record
6. MTBF calculation function: total uptime / number of failures per machine
7. Monthly report query: filter breakdowns by month, aggregate MTTR and MTBF per machine and overall
8. Daily technician report query: filter by date, return all PM completions and breakdown closures per technician
9. Notification helpers: overdue PMs, pending breakdowns

### Frontend
1. Login page with role-based redirect
2. Admin dashboard: machine master CRUD, user management, PM schedule creation, all reports
3. Production dashboard: report breakdown form (machine selector, auto-stamp intimation time)
4. Technician dashboard: list of assigned PMs with accept button, list of open breakdowns with accept/close form
5. PM Schedule list page (admin): table with due date color-coded alerts
6. Breakdown list page (admin): table showing full timeline per record
7. Monthly MTTR/MTBF report page: charts + table, filter by month
8. Daily Technician Report page: date picker, table showing all technicians and their tasks for that day
