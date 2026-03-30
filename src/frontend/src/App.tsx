import {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  INITIAL_BREAKDOWNS,
  INITIAL_MACHINES,
  INITIAL_PM_SCHEDULES,
  USERS,
  calcMTBF,
  calcMTTR,
  loadBreakdowns,
  loadMachines,
  loadPMs,
  saveBreakdowns,
  saveMachines,
  savePMs,
} from "./data";
import type {
  BreakdownReport,
  BreakdownStatus,
  Machine,
  PMSchedule,
  PMStatus,
  User,
} from "./types";

// ---- Contexts ----
interface AuthCtx {
  user: User | null;
  login: (u: User) => void;
  logout: () => void;
}
const AuthContext = createContext<AuthCtx>({
  user: null,
  login: () => {},
  logout: () => {},
});
const useAuth = () => useContext(AuthContext);

interface DataCtx {
  machines: Machine[];
  pms: PMSchedule[];
  breakdowns: BreakdownReport[];
  setMachines: (m: Machine[]) => void;
  setPMs: (p: PMSchedule[]) => void;
  setBreakdowns: (b: BreakdownReport[]) => void;
}
const DataContext = createContext<DataCtx>({
  machines: [],
  pms: [],
  breakdowns: [],
  setMachines: () => {},
  setPMs: () => {},
  setBreakdowns: () => {},
});
const useData = () => useContext(DataContext);

// ---- Helpers ----
function fmt(ts: number) {
  return new Date(ts).toLocaleString();
}
function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString();
}
function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
function toDateInput(ts: number) {
  return new Date(ts).toISOString().slice(0, 10);
}
function fromDateInput(s: string) {
  return new Date(s).getTime();
}
function uid() {
  return Math.random().toString(36).slice(2);
}

const BG = "#0F1115";
const SIDEBAR_BG = "#1A1F27";
const CARD_BG = "#1B212A";
const BORDER = "#2B3340";
const TEXT = "#E9EDF3";
const MUTED = "#A8B0BC";

// ---- Status Badge ----
function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "#F59E0B",
    accepted: "#3B82F6",
    completed: "#22C55E",
    open: "#EF4444",
    attending: "#F59E0B",
    closed: "#22C55E",
  };
  return (
    <span
      style={{
        background: `${colors[status]}22`,
        color: colors[status],
        border: `1px solid ${colors[status]}44`,
        borderRadius: 999,
        padding: "2px 10px",
        fontSize: 12,
        fontWeight: 600,
        textTransform: "capitalize",
      }}
    >
      {status}
    </span>
  );
}

// ---- Card ----
function Card({
  children,
  style,
}: { children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: CARD_BG,
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ---- Button ----
function Btn({
  children,
  onClick,
  variant = "primary",
  size = "md",
  style,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "danger" | "ghost" | "amber";
  size?: "sm" | "md";
  style?: React.CSSProperties;
  disabled?: boolean;
}) {
  const bg = {
    primary: "#3B82F6",
    danger: "#EF4444",
    ghost: "transparent",
    amber: "#F59E0B",
  }[variant];
  const pad = size === "sm" ? "4px 10px" : "8px 16px";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: bg,
        color: variant === "ghost" ? MUTED : "#fff",
        border: variant === "ghost" ? `1px solid ${BORDER}` : "none",
        borderRadius: 8,
        padding: pad,
        fontSize: size === "sm" ? 12 : 14,
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

// ---- Input ----
function Input({
  value,
  onChange,
  placeholder,
  type = "text",
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  style?: React.CSSProperties;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        background: "#222833",
        border: `1px solid ${BORDER}`,
        borderRadius: 8,
        padding: "8px 12px",
        color: TEXT,
        fontSize: 14,
        outline: "none",
        width: "100%",
        ...style,
      }}
    />
  );
}

// ---- Select ----
function Select({
  value,
  onChange,
  options,
  style,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  style?: React.CSSProperties;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: "#222833",
        border: `1px solid ${BORDER}`,
        borderRadius: 8,
        padding: "8px 12px",
        color: TEXT,
        fontSize: 14,
        outline: "none",
        width: "100%",
        ...style,
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

// ---- Modal ----
function Modal({
  title,
  children,
  onClose,
}: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#000a",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: CARD_BG,
          border: `1px solid ${BORDER}`,
          borderRadius: 14,
          padding: 28,
          minWidth: 380,
          maxWidth: 560,
          width: "90%",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <span style={{ color: TEXT, fontWeight: 700, fontSize: 18 }}>
            {title}
          </span>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: MUTED,
              fontSize: 20,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---- Table ----
function Table({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table
        style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}
      >
        <thead>
          <tr style={{ borderBottom: `1px solid ${BORDER}` }}>
            {headers.map((h, i) => (
              <th
                key={i}
                style={{
                  padding: "10px 12px",
                  textAlign: "left",
                  color: MUTED,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              style={{
                borderBottom: `1px solid ${BORDER}22`,
                background: i % 2 === 0 ? "transparent" : "#ffffff06",
              }}
            >
              {row.map((cell, j) => (
                <td
                  key={j}
                  style={{
                    padding: "10px 12px",
                    color: TEXT,
                    verticalAlign: "middle",
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div style={{ textAlign: "center", color: MUTED, padding: 32 }}>
          No records found
        </div>
      )}
    </div>
  );
}

// ---- KPI Card ----
function KpiCard({
  label,
  value,
  color,
}: { label: string; value: string | number; color: string }) {
  return (
    <div
      style={{
        background: CARD_BG,
        border: `1px solid ${BORDER}`,
        borderRadius: 12,
        padding: 20,
        flex: 1,
        minWidth: 140,
      }}
    >
      <div style={{ color: MUTED, fontSize: 12, marginBottom: 8 }}>{label}</div>
      <div style={{ color: color, fontSize: 28, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

// ---- Login Page ----
function LoginPage() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = () => {
    const user = USERS.find(
      (u) => u.username === username && u.password === password,
    );
    if (user) {
      login(user);
      setError("");
    } else setError("Invalid username or password");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: BG,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          background: CARD_BG,
          border: `1px solid ${BORDER}`,
          borderRadius: 16,
          padding: 40,
          width: 380,
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              fontSize: 28,
              fontWeight: 800,
              color: "#3B82F6",
              marginBottom: 4,
            }}
          >
            ⚙ CMMS
          </div>
          <div style={{ color: MUTED, fontSize: 14 }}>
            Maintenance Management System
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              color: MUTED,
              fontSize: 12,
              display: "block",
              marginBottom: 6,
            }}
          >
            USERNAME
          </div>
          <Input
            value={username}
            onChange={setUsername}
            placeholder="Enter username"
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              color: MUTED,
              fontSize: 12,
              display: "block",
              marginBottom: 6,
            }}
          >
            PASSWORD
          </div>
          <Input
            value={password}
            onChange={setPassword}
            placeholder="Enter password"
            type="password"
          />
        </div>
        {error && (
          <div style={{ color: "#EF4444", fontSize: 13, marginBottom: 12 }}>
            {error}
          </div>
        )}
        <Btn onClick={handleLogin} style={{ width: "100%" }}>
          Login
        </Btn>
        <div style={{ marginTop: 20, color: MUTED, fontSize: 12 }}>
          <div style={{ marginBottom: 4, fontWeight: 600 }}>
            Sample accounts:
          </div>
          <div>admin / admin123 (Admin)</div>
          <div>john / tech123 (Technician)</div>
          <div>ali / prod123 (Production)</div>
        </div>
      </div>
    </div>
  );
}

// ---- Sidebar ----
type Page =
  | "dashboard"
  | "machines"
  | "pm"
  | "breakdown"
  | "daily"
  | "analytics"
  | "users";

const NAV_ITEMS: { id: Page; label: string; icon: string; roles: string[] }[] =
  [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "📊",
      roles: ["admin", "technician", "production"],
    },
    { id: "machines", label: "Machine Master", icon: "⚙️", roles: ["admin"] },
    {
      id: "pm",
      label: "PM Schedules",
      icon: "🗓",
      roles: ["admin", "technician"],
    },
    {
      id: "breakdown",
      label: "Breakdowns",
      icon: "⚠️",
      roles: ["admin", "technician", "production"],
    },
    {
      id: "daily",
      label: "Daily Tech Report",
      icon: "📋",
      roles: ["admin", "technician"],
    },
    { id: "analytics", label: "Analytics", icon: "📈", roles: ["admin"] },
    { id: "users", label: "Users", icon: "👥", roles: ["admin"] },
  ];

function Sidebar({
  page,
  setPage,
  pendingCount,
  openBreakdowns,
}: {
  page: Page;
  setPage: (p: Page) => void;
  pendingCount: number;
  openBreakdowns: number;
}) {
  const { user } = useAuth();
  return (
    <div
      style={{
        width: 220,
        background: SIDEBAR_BG,
        borderRight: `1px solid ${BORDER}`,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: "24px 20px 16px",
          borderBottom: `1px solid ${BORDER}`,
        }}
      >
        <div style={{ fontSize: 20, fontWeight: 800, color: "#3B82F6" }}>
          ⚙ CMMS
        </div>
        <div style={{ color: MUTED, fontSize: 11, marginTop: 2 }}>
          Maintenance System
        </div>
      </div>
      <nav style={{ flex: 1, padding: "12px 0" }}>
        {NAV_ITEMS.filter((n) => n.roles.includes(user?.role || "")).map(
          (n) => (
            <button
              key={n.id}
              onClick={() => setPage(n.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                width: "100%",
                padding: "10px 20px",
                background: page === n.id ? "#2A313B" : "transparent",
                color: page === n.id ? TEXT : MUTED,
                border: "none",
                textAlign: "left",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: page === n.id ? 600 : 400,
                borderLeft:
                  page === n.id ? "3px solid #3B82F6" : "3px solid transparent",
              }}
            >
              <span>{n.icon}</span>
              <span style={{ flex: 1 }}>{n.label}</span>
              {n.id === "pm" && pendingCount > 0 && (
                <span
                  style={{
                    background: "#F59E0B",
                    color: "#000",
                    borderRadius: 999,
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "1px 6px",
                  }}
                >
                  {pendingCount}
                </span>
              )}
              {n.id === "breakdown" && openBreakdowns > 0 && (
                <span
                  style={{
                    background: "#EF4444",
                    color: "#fff",
                    borderRadius: 999,
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "1px 6px",
                  }}
                >
                  {openBreakdowns}
                </span>
              )}
            </button>
          ),
        )}
      </nav>
    </div>
  );
}

// ---- Header ----
function Header({ page }: { page: Page }) {
  const { user, logout } = useAuth();
  const titles: Record<Page, string> = {
    dashboard: "Dashboard",
    machines: "Machine Master",
    pm: "PM Schedules",
    breakdown: "Breakdown Reports",
    daily: "Daily Technician Report",
    analytics: "Analytics",
    users: "Users",
  };
  return (
    <div
      style={{
        height: 60,
        background: SIDEBAR_BG,
        borderBottom: `1px solid ${BORDER}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        flexShrink: 0,
      }}
    >
      <span style={{ color: TEXT, fontWeight: 700, fontSize: 18 }}>
        {titles[page]}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ color: MUTED, fontSize: 13 }}>
          {user?.name} ·{" "}
          <span style={{ textTransform: "capitalize" }}>{user?.role}</span>
        </span>
        <Btn variant="ghost" size="sm" onClick={logout}>
          Logout
        </Btn>
      </div>
    </div>
  );
}

// ---- Dashboard Page ----
function DashboardPage() {
  const { user } = useAuth();
  const { machines, pms, breakdowns } = useData();
  const pendingPMs = pms.filter((p) => p.status === "pending").length;
  const openBD = breakdowns.filter(
    (b) => b.status === "open" || b.status === "attending",
  ).length;
  const closedBD = breakdowns.filter(
    (b) => b.status === "closed" && b.finishTime,
  );
  const avgMTTR = closedBD.length
    ? Math.round(
        closedBD.reduce(
          (s, b) => s + (b.finishTime! - b.intimationTime) / 60000,
          0,
        ) / closedBD.length,
      )
    : 0;

  const myPMs = pms.filter(
    (p) => p.assignedTechnicianId === user?.id && p.status !== "completed",
  );
  const myBD = breakdowns.filter(
    (b) => b.attendedByUserId === user?.id && b.status !== "closed",
  );
  const myReported = breakdowns.filter((b) => b.reportedByUserId === user?.id);

  const recent = [...breakdowns]
    .sort((a, b) => b.intimationTime - a.intimationTime)
    .slice(0, 8);
  const getMachine = (id: string) =>
    machines.find((m) => m.id === id)?.name || id;
  const getUser = (id?: string) =>
    id ? USERS.find((u) => u.id === id)?.name || id : "-";

  return (
    <div style={{ padding: 24 }}>
      {user?.role === "admin" && (
        <div
          style={{
            display: "flex",
            gap: 16,
            marginBottom: 24,
            flexWrap: "wrap",
          }}
        >
          <KpiCard
            label="Total Machines"
            value={machines.length}
            color="#3B82F6"
          />
          <KpiCard label="Pending PMs" value={pendingPMs} color="#F59E0B" />
          <KpiCard label="Open Breakdowns" value={openBD} color="#EF4444" />
          <KpiCard label="Avg MTTR (min)" value={avgMTTR} color="#F4B860" />
          <KpiCard
            label="Closed Breakdowns"
            value={closedBD.length}
            color="#22C55E"
          />
        </div>
      )}
      {user?.role === "technician" && (
        <div
          style={{
            display: "flex",
            gap: 16,
            marginBottom: 24,
            flexWrap: "wrap",
          }}
        >
          <KpiCard
            label="My Pending PMs"
            value={myPMs.length}
            color="#F59E0B"
          />
          <KpiCard
            label="My Active Breakdowns"
            value={myBD.length}
            color="#EF4444"
          />
        </div>
      )}
      {user?.role === "production" && (
        <div
          style={{
            display: "flex",
            gap: 16,
            marginBottom: 24,
            flexWrap: "wrap",
          }}
        >
          <KpiCard
            label="My Reported Breakdowns"
            value={myReported.length}
            color="#EF4444"
          />
          <KpiCard
            label="Open"
            value={myReported.filter((b) => b.status === "open").length}
            color="#F59E0B"
          />
          <KpiCard
            label="Resolved"
            value={myReported.filter((b) => b.status === "closed").length}
            color="#22C55E"
          />
        </div>
      )}
      <Card>
        <div style={{ color: TEXT, fontWeight: 600, marginBottom: 16 }}>
          Recent Breakdown Activity
        </div>
        <Table
          headers={["Machine", "Reported By", "Time", "Status", "Attended By"]}
          rows={recent.map((b) => [
            getMachine(b.machineId),
            getUser(b.reportedByUserId),
            fmt(b.intimationTime),
            <StatusBadge status={b.status} />,
            getUser(b.attendedByUserId),
          ])}
        />
      </Card>
    </div>
  );
}

// ---- Machine Master Page ----
function MachineMasterPage() {
  const { machines, setMachines } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [isCritical, setIsCritical] = useState(true);
  const [editId, setEditId] = useState<string | null>(null);

  const save = () => {
    if (!name.trim()) return;
    if (editId) {
      const updated = machines.map((m) =>
        m.id === editId ? { ...m, name, isCritical } : m,
      );
      setMachines(updated);
      saveMachines(updated);
    } else {
      const updated = [
        ...machines,
        { id: uid(), name, isCritical, createdAt: Date.now() },
      ];
      setMachines(updated);
      saveMachines(updated);
    }
    setShowAdd(false);
    setName("");
    setIsCritical(true);
    setEditId(null);
  };

  const del = (id: string) => {
    const updated = machines.filter((m) => m.id !== id);
    setMachines(updated);
    saveMachines(updated);
  };

  const edit = (m: Machine) => {
    setEditId(m.id);
    setName(m.name);
    setIsCritical(m.isCritical);
    setShowAdd(true);
  };

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <span style={{ color: TEXT, fontSize: 16, fontWeight: 600 }}>
          Machines ({machines.length})
        </span>
        <Btn
          onClick={() => {
            setShowAdd(true);
            setEditId(null);
            setName("");
            setIsCritical(true);
          }}
        >
          + Add Machine
        </Btn>
      </div>
      <Card>
        <Table
          headers={["Machine Name", "Type", "Created", "Actions"]}
          rows={machines.map((m) => [
            <span style={{ color: TEXT, fontWeight: 500 }}>{m.name}</span>,
            <StatusBadge status={m.isCritical ? "open" : "completed"} />,
            fmtDate(m.createdAt),
            <div style={{ display: "flex", gap: 8 }}>
              <Btn size="sm" variant="ghost" onClick={() => edit(m)}>
                Edit
              </Btn>
              <Btn size="sm" variant="danger" onClick={() => del(m.id)}>
                Delete
              </Btn>
            </div>,
          ])}
        />
      </Card>
      {showAdd && (
        <Modal
          title={editId ? "Edit Machine" : "Add Machine"}
          onClose={() => setShowAdd(false)}
        >
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                color: MUTED,
                fontSize: 12,
                display: "block",
                marginBottom: 6,
              }}
            >
              MACHINE NAME
            </div>
            <Input value={name} onChange={setName} placeholder="Machine name" />
          </div>
          <div style={{ marginBottom: 20 }}>
            <div
              style={{
                color: MUTED,
                fontSize: 12,
                display: "block",
                marginBottom: 6,
              }}
            >
              TYPE
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                onClick={() => setIsCritical(true)}
                style={{
                  flex: 1,
                  padding: 10,
                  background: isCritical ? "#EF444422" : "transparent",
                  border: `1px solid ${isCritical ? "#EF4444" : BORDER}`,
                  borderRadius: 8,
                  color: isCritical ? "#EF4444" : MUTED,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Critical
              </button>
              <button
                onClick={() => setIsCritical(false)}
                style={{
                  flex: 1,
                  padding: 10,
                  background: !isCritical ? "#22C55E22" : "transparent",
                  border: `1px solid ${!isCritical ? "#22C55E" : BORDER}`,
                  borderRadius: 8,
                  color: !isCritical ? "#22C55E" : MUTED,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Non-Critical
              </button>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <Btn onClick={save} style={{ flex: 1 }}>
              Save
            </Btn>
            <Btn
              variant="ghost"
              onClick={() => setShowAdd(false)}
              style={{ flex: 1 }}
            >
              Cancel
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---- PM Schedules Page ----
function PMSchedulesPage() {
  const { user } = useAuth();
  const { machines, pms, setPMs } = useData();
  const [showAdd, setShowAdd] = useState(false);
  const [machineId, setMachineId] = useState("");
  const [frequency, setFrequency] = useState("monthly");
  const [techId, setTechId] = useState("u2");
  const [dueDate, setDueDate] = useState(toDateInput(Date.now()));

  const visiblePMs =
    user?.role === "technician"
      ? pms.filter((p) => p.assignedTechnicianId === user.id)
      : pms;
  const getMachine = (id: string) =>
    machines.find((m) => m.id === id)?.name || id;
  const getTech = (id: string) => USERS.find((u) => u.id === id)?.name || id;

  const updateStatus = (
    id: string,
    status: PMStatus,
    extra?: Partial<PMSchedule>,
  ) => {
    const updated = pms.map((p) =>
      p.id === id ? { ...p, status, ...extra } : p,
    );
    setPMs(updated);
    savePMs(updated);
  };

  const addPM = () => {
    if (!machineId) return;
    const updated = [
      ...pms,
      {
        id: uid(),
        machineId,
        frequency: frequency as PMSchedule["frequency"],
        assignedTechnicianId: techId,
        dueDate: fromDateInput(dueDate),
        status: "pending" as PMStatus,
      },
    ];
    setPMs(updated);
    savePMs(updated);
    setShowAdd(false);
  };

  const dueDateColor = (ts: number) => {
    const diff = ts - Date.now();
    if (diff < 0) return "#EF4444";
    if (diff < 3 * 86400000) return "#F59E0B";
    return MUTED;
  };

  const pendingCount = pms.filter((p) => p.status === "pending").length;

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: TEXT, fontSize: 16, fontWeight: 600 }}>
            PM Schedules
          </span>
          {pendingCount > 0 && (
            <span
              style={{
                background: "#F59E0B22",
                color: "#F59E0B",
                border: "1px solid #F59E0B44",
                borderRadius: 999,
                fontSize: 12,
                padding: "2px 10px",
              }}
            >
              ⚠ {pendingCount} Pending
            </span>
          )}
        </div>
        {user?.role === "admin" && (
          <Btn onClick={() => setShowAdd(true)}>+ Add PM Schedule</Btn>
        )}
      </div>
      <Card>
        <Table
          headers={[
            "Machine",
            "Frequency",
            "Assigned To",
            "Due Date",
            "Status",
            "Actions",
          ]}
          rows={visiblePMs.map((p) => [
            getMachine(p.machineId),
            <span style={{ textTransform: "capitalize" }}>{p.frequency}</span>,
            getTech(p.assignedTechnicianId),
            <span style={{ color: dueDateColor(p.dueDate), fontWeight: 500 }}>
              {fmtDate(p.dueDate)}
            </span>,
            <StatusBadge status={p.status} />,
            <div style={{ display: "flex", gap: 6 }}>
              {p.status === "pending" &&
                (user?.role === "admin" ||
                  user?.id === p.assignedTechnicianId) && (
                  <Btn
                    size="sm"
                    variant="amber"
                    onClick={() =>
                      updateStatus(p.id, "accepted", { acceptedAt: Date.now() })
                    }
                  >
                    Accept
                  </Btn>
                )}
              {p.status === "accepted" &&
                (user?.role === "admin" ||
                  user?.id === p.assignedTechnicianId) && (
                  <Btn
                    size="sm"
                    onClick={() =>
                      updateStatus(p.id, "completed", {
                        completedAt: Date.now(),
                      })
                    }
                  >
                    Complete
                  </Btn>
                )}
            </div>,
          ])}
        />
      </Card>
      {showAdd && (
        <Modal title="Add PM Schedule" onClose={() => setShowAdd(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                MACHINE
              </div>
              <Select
                value={machineId}
                onChange={setMachineId}
                options={[
                  { value: "", label: "Select machine..." },
                  ...machines.map((m) => ({ value: m.id, label: m.name })),
                ]}
              />
            </div>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                FREQUENCY
              </div>
              <Select
                value={frequency}
                onChange={setFrequency}
                options={[
                  "daily",
                  "weekly",
                  "monthly",
                  "quarterly",
                  "yearly",
                ].map((f) => ({
                  value: f,
                  label: f.charAt(0).toUpperCase() + f.slice(1),
                }))}
              />
            </div>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                ASSIGN TECHNICIAN
              </div>
              <Select
                value={techId}
                onChange={setTechId}
                options={USERS.filter((u) => u.role === "technician").map(
                  (u) => ({ value: u.id, label: u.name }),
                )}
              />
            </div>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                DUE DATE
              </div>
              <Input value={dueDate} onChange={setDueDate} type="date" />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={addPM} style={{ flex: 1 }}>
                Add Schedule
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => setShowAdd(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---- Breakdown Page ----
function BreakdownPage() {
  const { user } = useAuth();
  const { machines, breakdowns, setBreakdowns } = useData();
  const [showReport, setShowReport] = useState(false);
  const [closeId, setCloseId] = useState<string | null>(null);
  const [machineId, setMachineId] = useState("");
  const [description, setDescription] = useState("");
  const [problem, setProblem] = useState("");
  const [correctiveAction, setCorrectiveAction] = useState("");

  const getMachine = (id: string) =>
    machines.find((m) => m.id === id)?.name || id;
  const getUser = (id?: string) =>
    id ? USERS.find((u) => u.id === id)?.name || id : "-";

  const visibleBD =
    user?.role === "production"
      ? breakdowns.filter((b) => b.reportedByUserId === user.id)
      : user?.role === "technician"
        ? breakdowns.filter(
            (b) => b.status !== "closed" || b.attendedByUserId === user.id,
          )
        : breakdowns;

  const reportBreakdown = () => {
    if (!machineId) return;
    const updated = [
      ...breakdowns,
      {
        id: uid(),
        machineId,
        reportedByUserId: user!.id,
        intimationTime: Date.now(),
        status: "open" as BreakdownStatus,
        description,
      },
    ];
    setBreakdowns(updated);
    saveBreakdowns(updated);
    setShowReport(false);
    setMachineId("");
    setDescription("");
  };

  const acceptBreakdown = (id: string) => {
    const updated = breakdowns.map((b) =>
      b.id === id
        ? {
            ...b,
            status: "attending" as BreakdownStatus,
            attendingTime: Date.now(),
            attendedByUserId: user!.id,
          }
        : b,
    );
    setBreakdowns(updated);
    saveBreakdowns(updated);
  };

  const closeBreakdown = () => {
    if (!closeId || !problem) return;
    const updated = breakdowns.map((b) =>
      b.id === closeId
        ? {
            ...b,
            status: "closed" as BreakdownStatus,
            finishTime: Date.now(),
            problem,
            correctiveAction,
          }
        : b,
    );
    setBreakdowns(updated);
    saveBreakdowns(updated);
    setCloseId(null);
    setProblem("");
    setCorrectiveAction("");
  };

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <span style={{ color: TEXT, fontSize: 16, fontWeight: 600 }}>
          Breakdown Reports
        </span>
        {user?.role === "production" && (
          <Btn variant="danger" onClick={() => setShowReport(true)}>
            ⚠ Report Breakdown
          </Btn>
        )}
      </div>
      <Card>
        <Table
          headers={[
            "Machine",
            "Reported By",
            "Intimation",
            "Attending Time",
            "Finish Time",
            "MTTR (min)",
            "Problem",
            "Status",
            "Actions",
          ]}
          rows={visibleBD.map((b) => [
            getMachine(b.machineId),
            getUser(b.reportedByUserId),
            fmtTime(b.intimationTime),
            b.attendingTime ? fmtTime(b.attendingTime) : "-",
            b.finishTime ? fmtTime(b.finishTime) : "-",
            calcMTTR(b) !== null ? calcMTTR(b) : "-",
            b.problem || b.description || "-",
            <StatusBadge status={b.status} />,
            <div style={{ display: "flex", gap: 6 }}>
              {b.status === "open" && user?.role === "technician" && (
                <Btn
                  size="sm"
                  variant="amber"
                  onClick={() => acceptBreakdown(b.id)}
                >
                  Accept
                </Btn>
              )}
              {b.status === "attending" &&
                user?.role === "technician" &&
                b.attendedByUserId === user.id && (
                  <Btn size="sm" onClick={() => setCloseId(b.id)}>
                    Close
                  </Btn>
                )}
              {b.status === "attending" && user?.role === "admin" && (
                <Btn size="sm" onClick={() => setCloseId(b.id)}>
                  Close
                </Btn>
              )}
            </div>,
          ])}
        />
      </Card>

      {showReport && (
        <Modal title="Report Breakdown" onClose={() => setShowReport(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                MACHINE
              </div>
              <Select
                value={machineId}
                onChange={setMachineId}
                options={[
                  { value: "", label: "Select machine..." },
                  ...machines.map((m) => ({ value: m.id, label: m.name })),
                ]}
              />
            </div>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                DESCRIPTION
              </div>
              <Input
                value={description}
                onChange={setDescription}
                placeholder="Describe the issue"
              />
            </div>
            <div
              style={{
                background: "#3B82F611",
                border: "1px solid #3B82F644",
                borderRadius: 8,
                padding: 10,
                color: MUTED,
                fontSize: 12,
              }}
            >
              ⏱ Intimation time will be auto-stamped on submission
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn
                variant="danger"
                onClick={reportBreakdown}
                style={{ flex: 1 }}
              >
                Submit Report
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => setShowReport(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {closeId && (
        <Modal title="Close Breakdown" onClose={() => setCloseId(null)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                PROBLEM FOUND
              </div>
              <Input
                value={problem}
                onChange={setProblem}
                placeholder="Describe the problem"
              />
            </div>
            <div>
              <div
                style={{
                  color: MUTED,
                  fontSize: 12,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                CORRECTIVE ACTION
              </div>
              <Input
                value={correctiveAction}
                onChange={setCorrectiveAction}
                placeholder="Describe corrective action taken"
              />
            </div>
            <div
              style={{
                background: "#22C55E11",
                border: "1px solid #22C55E44",
                borderRadius: 8,
                padding: 10,
                color: MUTED,
                fontSize: 12,
              }}
            >
              ⏱ Finish time will be auto-stamped and MTTR calculated
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={closeBreakdown} style={{ flex: 1 }}>
                Close Breakdown
              </Btn>
              <Btn
                variant="ghost"
                onClick={() => setCloseId(null)}
                style={{ flex: 1 }}
              >
                Cancel
              </Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---- Daily Tech Report Page ----
function DailyTechReportPage() {
  const { machines, pms, breakdowns } = useData();
  const today = toDateInput(Date.now());
  const [selectedDate, setSelectedDate] = useState(today);

  const getMachine = (id: string) =>
    machines.find((m) => m.id === id)?.name || id;
  const getTech = (id?: string) =>
    id ? USERS.find((u) => u.id === id)?.name || id : "-";

  const isSameDay = (ts: number, dateStr: string) => {
    const d = new Date(ts);
    return toDateInput(d.getTime()) === dateStr;
  };

  const completedPMs = pms.filter(
    (p) =>
      p.status === "completed" &&
      p.completedAt &&
      isSameDay(p.completedAt, selectedDate),
  );
  const closedBDs = breakdowns.filter(
    (b) =>
      b.status === "closed" &&
      b.finishTime &&
      isSameDay(b.finishTime, selectedDate),
  );

  type Row = {
    tech: string;
    taskType: string;
    machine: string;
    description: string;
    startTime: number;
    endTime: number;
    duration: number;
    status: string;
  };

  const rows: Row[] = [
    ...completedPMs.map((p) => ({
      tech: getTech(p.assignedTechnicianId),
      taskType: "PM",
      machine: getMachine(p.machineId),
      description: `${p.frequency.charAt(0).toUpperCase() + p.frequency.slice(1)} PM`,
      startTime: p.acceptedAt || p.completedAt!,
      endTime: p.completedAt!,
      duration: Math.round(
        (p.completedAt! - (p.acceptedAt || p.completedAt!)) / 60000,
      ),
      status: "completed",
    })),
    ...closedBDs.map((b) => ({
      tech: getTech(b.attendedByUserId),
      taskType: "Breakdown",
      machine: getMachine(b.machineId),
      description: b.problem || b.description,
      startTime: b.attendingTime || b.intimationTime,
      endTime: b.finishTime!,
      duration: Math.round(
        (b.finishTime! - (b.attendingTime || b.intimationTime)) / 60000,
      ),
      status: "closed",
    })),
  ].sort((a, b) => a.startTime - b.startTime);

  const techGroups = USERS.filter((u) => u.role === "technician").map((u) => ({
    name: u.name,
    tasks: rows.filter((r) => r.tech === u.name),
  }));

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <span style={{ color: TEXT, fontSize: 16, fontWeight: 600 }}>
          Daily Technician Report
        </span>
        <Input
          value={selectedDate}
          onChange={setSelectedDate}
          type="date"
          style={{ width: 180 }}
        />
        <span style={{ color: MUTED, fontSize: 13 }}>
          {rows.length} total tasks
        </span>
      </div>

      {/* Summary cards per technician */}
      <div
        style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}
      >
        {techGroups.map((g) => (
          <div
            key={g.name}
            style={{
              background: CARD_BG,
              border: `1px solid ${BORDER}`,
              borderRadius: 12,
              padding: 16,
              minWidth: 160,
            }}
          >
            <div style={{ color: MUTED, fontSize: 12, marginBottom: 4 }}>
              {g.name}
            </div>
            <div style={{ color: TEXT, fontSize: 22, fontWeight: 700 }}>
              {g.tasks.length}
            </div>
            <div style={{ color: MUTED, fontSize: 12 }}>tasks</div>
            <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
              <span
                style={{
                  background: "#3B82F622",
                  color: "#3B82F6",
                  borderRadius: 999,
                  fontSize: 11,
                  padding: "1px 6px",
                }}
              >
                {g.tasks.filter((t) => t.taskType === "PM").length} PM
              </span>
              <span
                style={{
                  background: "#EF444422",
                  color: "#EF4444",
                  borderRadius: 999,
                  fontSize: 11,
                  padding: "1px 6px",
                }}
              >
                {g.tasks.filter((t) => t.taskType === "Breakdown").length} BD
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* All technicians combined table */}
      <Card>
        <div style={{ color: TEXT, fontWeight: 600, marginBottom: 16 }}>
          All Technicians Work —{" "}
          {new Date(selectedDate).toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
        <Table
          headers={[
            "Technician",
            "Task Type",
            "Machine",
            "Description / Problem",
            "Start Time",
            "End Time",
            "Duration (min)",
            "Status",
          ]}
          rows={rows.map((r) => [
            <span style={{ color: "#60A5FA", fontWeight: 500 }}>{r.tech}</span>,
            <span
              style={{
                background: r.taskType === "PM" ? "#3B82F622" : "#EF444422",
                color: r.taskType === "PM" ? "#3B82F6" : "#EF4444",
                borderRadius: 999,
                fontSize: 12,
                padding: "2px 8px",
                fontWeight: 600,
              }}
            >
              {r.taskType}
            </span>,
            r.machine,
            r.description,
            fmtTime(r.startTime),
            fmtTime(r.endTime),
            r.duration > 0 ? r.duration : "-",
            <StatusBadge status={r.status} />,
          ])}
        />
        {rows.length === 0 && (
          <div style={{ textAlign: "center", color: MUTED, padding: 32 }}>
            No technician work recorded for this date
          </div>
        )}
      </Card>
    </div>
  );
}

// ---- Analytics Page ----
function AnalyticsPage() {
  const { machines, breakdowns } = useData();
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const filtered = breakdowns.filter((b) => {
    const d = new Date(b.intimationTime);
    return (
      d.getMonth() + 1 === month &&
      d.getFullYear() === year &&
      b.status === "closed" &&
      b.finishTime
    );
  });

  const avgMTTR = filtered.length
    ? Math.round(
        filtered.reduce(
          (s, b) => s + (b.finishTime! - b.intimationTime) / 60000,
          0,
        ) / filtered.length,
      )
    : 0;

  const perMachine = machines
    .map((m) => {
      const mBD = filtered.filter((b) => b.machineId === m.id);
      const totalDown = mBD.reduce(
        (s, b) => s + (b.finishTime! - b.intimationTime) / 60000,
        0,
      );
      const avgM = mBD.length ? Math.round(totalDown / mBD.length) : 0;
      const mtbf = calcMTBF(m.id, breakdowns);
      return {
        machine: m.name,
        count: mBD.length,
        totalDown: Math.round(totalDown),
        avgMTTR: avgM,
        mtbf: mtbf !== null ? mtbf : "-",
      };
    })
    .filter((r) => r.count > 0);

  // Trend data for last 6 months
  const trendData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(year, month - 1 - (5 - i), 1);
    const m2 = d.getMonth() + 1;
    const y2 = d.getFullYear();
    const bds = breakdowns.filter((b) => {
      const dd = new Date(b.intimationTime);
      return (
        dd.getMonth() + 1 === m2 &&
        dd.getFullYear() === y2 &&
        b.status === "closed" &&
        b.finishTime
      );
    });
    const avgT = bds.length
      ? Math.round(
          bds.reduce(
            (s, b) => s + (b.finishTime! - b.intimationTime) / 60000,
            0,
          ) / bds.length,
        )
      : 0;
    return {
      name: d.toLocaleString("default", { month: "short" }),
      MTTR: avgT,
      count: bds.length,
    };
  });

  const months = Array.from({ length: 12 }, (_, i) => ({
    value: String(i + 1),
    label: new Date(2000, i, 1).toLocaleString("default", { month: "long" }),
  }));
  const years = [2024, 2025, 2026].map((y) => ({
    value: String(y),
    label: String(y),
  }));

  return (
    <div style={{ padding: 24 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <span style={{ color: TEXT, fontSize: 16, fontWeight: 600 }}>
          Monthly Analytics
        </span>
        <Select
          value={String(month)}
          onChange={(v) => setMonth(Number(v))}
          options={months}
          style={{ width: 140 }}
        />
        <Select
          value={String(year)}
          onChange={(v) => setYear(Number(v))}
          options={years}
          style={{ width: 100 }}
        />
      </div>
      <div
        style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}
      >
        <KpiCard
          label="Total Breakdowns"
          value={filtered.length}
          color="#EF4444"
        />
        <KpiCard label="Avg MTTR (min)" value={avgMTTR} color="#F59E0B" />
        <KpiCard
          label="Machines Affected"
          value={perMachine.length}
          color="#3B82F6"
        />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 20,
          marginBottom: 24,
        }}
      >
        <Card>
          <div style={{ color: TEXT, fontWeight: 600, marginBottom: 16 }}>
            MTTR Trend (last 6 months)
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke={BORDER} />
              <XAxis
                dataKey="name"
                stroke={MUTED}
                tick={{ fontSize: 12, fill: MUTED }}
              />
              <YAxis stroke={MUTED} tick={{ fontSize: 12, fill: MUTED }} />
              <Tooltip
                contentStyle={{
                  background: CARD_BG,
                  border: `1px solid ${BORDER}`,
                  color: TEXT,
                }}
              />
              <Line
                type="monotone"
                dataKey="MTTR"
                stroke="#F59E0B"
                strokeWidth={2}
                dot={{ fill: "#F59E0B" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <div style={{ color: TEXT, fontWeight: 600, marginBottom: 16 }}>
            Breakdown Count Trend
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke={BORDER} />
              <XAxis
                dataKey="name"
                stroke={MUTED}
                tick={{ fontSize: 12, fill: MUTED }}
              />
              <YAxis stroke={MUTED} tick={{ fontSize: 12, fill: MUTED }} />
              <Tooltip
                contentStyle={{
                  background: CARD_BG,
                  border: `1px solid ${BORDER}`,
                  color: TEXT,
                }}
              />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ fill: "#3B82F6" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card>
        <div style={{ color: TEXT, fontWeight: 600, marginBottom: 16 }}>
          Per Machine Report
        </div>
        <Table
          headers={[
            "Machine",
            "Breakdowns",
            "Total Downtime (min)",
            "Avg MTTR (min)",
            "MTBF (hrs)",
          ]}
          rows={perMachine.map((r) => [
            r.machine,
            r.count,
            r.totalDown,
            r.avgMTTR,
            r.mtbf,
          ])}
        />
        {perMachine.length === 0 && (
          <div style={{ textAlign: "center", color: MUTED, padding: 32 }}>
            No closed breakdowns for this month
          </div>
        )}
      </Card>
    </div>
  );
}

// ---- Users Page ----
function UsersPage() {
  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 20 }}>
        <span style={{ color: TEXT, fontSize: 16, fontWeight: 600 }}>
          System Users
        </span>
      </div>
      <Card>
        <Table
          headers={["Name", "Username", "Role"]}
          rows={USERS.map((u) => [
            u.name,
            u.username,
            <span style={{ textTransform: "capitalize" }}>
              <StatusBadge
                status={
                  u.role === "admin"
                    ? "completed"
                    : u.role === "technician"
                      ? "accepted"
                      : "pending"
                }
              />
            </span>,
          ])}
        />
      </Card>
    </div>
  );
}

// ---- App Shell ----
function AppShell() {
  const { user } = useAuth();
  const defaultPage: Page =
    user?.role === "production"
      ? "breakdown"
      : user?.role === "technician"
        ? "pm"
        : "dashboard";
  const [page, setPage] = useState<Page>(defaultPage);
  const { pms, breakdowns } = useData();

  const pendingCount = pms.filter((p) => p.status === "pending").length;
  const openBreakdowns = breakdowns.filter((b) => b.status === "open").length;

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        background: BG,
        fontFamily: "Inter, system-ui, sans-serif",
        overflow: "hidden",
      }}
    >
      <Sidebar
        page={page}
        setPage={setPage}
        pendingCount={pendingCount}
        openBreakdowns={openBreakdowns}
      />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Header page={page} />
        <div style={{ flex: 1, overflowY: "auto" }}>
          {page === "dashboard" && <DashboardPage />}
          {page === "machines" && <MachineMasterPage />}
          {page === "pm" && <PMSchedulesPage />}
          {page === "breakdown" && <BreakdownPage />}
          {page === "daily" && <DailyTechReportPage />}
          {page === "analytics" && <AnalyticsPage />}
          {page === "users" && <UsersPage />}
        </div>
      </div>
    </div>
  );
}

// ---- Root App ----
export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const s = localStorage.getItem("cmms_user");
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });
  const [machines, setMachinesState] = useState(() => loadMachines());
  const [pms, setPMsState] = useState(() => loadPMs());
  const [breakdowns, setBreakdownsState] = useState(() => loadBreakdowns());

  const login = (u: User) => {
    setUser(u);
    localStorage.setItem("cmms_user", JSON.stringify(u));
  };
  const logout = () => {
    setUser(null);
    localStorage.removeItem("cmms_user");
  };

  const setMachines = (m: Machine[]) => {
    setMachinesState(m);
    saveMachines(m);
  };
  const setPMs = (p: PMSchedule[]) => {
    setPMsState(p);
    savePMs(p);
  };
  const setBreakdowns = (b: BreakdownReport[]) => {
    setBreakdownsState(b);
    saveBreakdowns(b);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <DataContext.Provider
        value={{
          machines,
          pms,
          breakdowns,
          setMachines,
          setPMs,
          setBreakdowns,
        }}
      >
        {user ? <AppShell /> : <LoginPage />}
      </DataContext.Provider>
    </AuthContext.Provider>
  );
}
