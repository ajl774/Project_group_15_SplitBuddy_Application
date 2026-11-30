import {
  Activity as ActivityIcon,
  BarChart3,
  HandCoins,
  LayoutGrid,
  LogOut,
  ReceiptText,
  Settings,
  Split,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import Avatar from "../components/Avatar";
import ExpenseModal from "../components/ExpenseModal";
import Logo from "../components/Logo";
import { ConfirmDialog } from "../components/Modal";
import NotificationBell from "../components/NotificationBell";
import ReminderModal from "../components/ReminderModal";
import SettleModal from "../components/SettleModal";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import type { Balance, Expense, View } from "../types";
import { formatCents, initialsOf } from "../utils/format";

type NavItem = {
  id: View;
  label: string;
  shortLabel?: string;
  path: string;
  icon: typeof LayoutGrid;
  section: "Workspace" | "Manage";
  /** Reached from the bell on small screens instead of the bottom bar. */
  desktopOnly?: boolean;
};

const navItems: NavItem[] = [
  { id: "home", label: "Overview", path: "/dashboard", icon: LayoutGrid, section: "Workspace" },
  {
    id: "expenses",
    label: "Expenses",
    path: "/dashboard/expenses",
    icon: ReceiptText,
    section: "Workspace",
  },
  {
    id: "split",
    label: "Split a bill",
    shortLabel: "Split",
    path: "/dashboard/split",
    icon: Split,
    section: "Workspace",
  },
  {
    id: "payments",
    label: "Payments",
    path: "/dashboard/payments",
    icon: HandCoins,
    section: "Workspace",
  },
  {
    id: "reports",
    label: "Reports",
    path: "/dashboard/reports",
    icon: BarChart3,
    section: "Workspace",
  },
  { id: "groups", label: "Groups", path: "/dashboard/groups", icon: Users, section: "Manage" },
  {
    id: "activity",
    label: "Activity",
    path: "/dashboard/activity",
    icon: ActivityIcon,
    section: "Manage",
    desktopOnly: true,
  },
];

type Dialog =
  | { type: "expense"; expense?: Expense; groupId?: number | null }
  | { type: "delete-expense"; expense: Expense }
  | { type: "settle"; balance: Balance }
  | { type: "remind"; balance: Balance };

export type DashboardContext = {
  openAddExpense: (groupId?: number) => void;
  openEditExpense: (expense: Expense) => void;
  openDeleteExpense: (expense: Expense) => void;
  openSettle: (balance: Balance) => void;
  openReminder: (balance: Balance) => void;
  goTo: (view: View) => void;
};

export const useDashboard = () => useOutletContext<DashboardContext>();

export default function DashboardLayout() {
  const { user, logOut } = useAuth();
  const { activity, deleteExpense, groups } = useData();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const path = pathname.replace(/\/$/, "");
  const active =
    navItems.find(
      (item) => path === item.path || (item.id !== "home" && path.startsWith(`${item.path}/`)),
    ) ?? navItems[0];
  const goTo = (view: View) => navigate(navItems.find((item) => item.id === view)!.path);
  const initials = initialsOf(user?.name ?? "");
  const unread = activity.filter((a) => !a.read).length;
  const close = () => setDialog(null);

  const handleLogOut = () => {
    logOut();
    navigate("/");
  };

  const context: DashboardContext = {
    openAddExpense: (groupId) => setDialog({ type: "expense", groupId }),
    openEditExpense: (expense) => setDialog({ type: "expense", expense }),
    openDeleteExpense: (expense) => setDialog({ type: "delete-expense", expense }),
    openSettle: (balance) => setDialog({ type: "settle", balance }),
    openReminder: (balance) => setDialog({ type: "remind", balance }),
    goTo,
  };

  const navButton = (item: NavItem) => {
    const Icon = item.icon;
    const count = item.id === "groups" ? groups.length : item.id === "activity" ? unread : 0;
    return (
      <button
        className={active.id === item.id ? "active" : ""}
        aria-current={active.id === item.id ? "page" : undefined}
        onClick={() => navigate(item.path)}
        key={item.id}
      >
        <Icon size={18} />
        <span>{item.label}</span>
        {count > 0 && <b>{count}</b>}
      </button>
    );
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Logo to="/dashboard" />
        <nav aria-label="Main navigation">
          <span className="nav-label">Workspace</span>
          {navItems.filter((item) => item.section === "Workspace").map(navButton)}
          <span className="nav-label secondary-label">Manage</span>
          {navItems.filter((item) => item.section === "Manage").map(navButton)}
          <button>
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </nav>
        <div className="sidebar-profile">
          <Avatar initials={initials} small />
          <div>
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <button
            className="logout-button"
            onClick={handleLogOut}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>
      <main>
        <header className="topbar">
          <div className="mobile-logo">
            <Logo to="/dashboard" />
          </div>
          <span className="breadcrumb">
            SplitBuddy <b>/</b> {active.label}
          </span>
          <div className="top-actions">
            <NotificationBell />
            <button
              className="icon-button mobile-logout"
              onClick={handleLogOut}
              aria-label="Log out"
            >
              <LogOut size={17} />
            </button>
            <Avatar initials={initials} small />
          </div>
        </header>
        <div className="page-content">
          <Outlet context={context} />
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems
          .filter((item) => !item.desktopOnly)
          .map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={active.id === item.id ? "active" : ""}
                aria-current={active.id === item.id ? "page" : undefined}
                onClick={() => navigate(item.path)}
                key={item.id}
              >
                <Icon size={20} />
                <span>{item.shortLabel ?? item.label}</span>
              </button>
            );
          })}
      </nav>
      {dialog?.type === "expense" && (
        <ExpenseModal expense={dialog.expense} groupId={dialog.groupId} onClose={close} />
      )}
      {dialog?.type === "delete-expense" && (
        <ConfirmDialog
          title="Delete this expense?"
          copy={
            <>
              “{dialog.expense.title}” ({formatCents(dialog.expense.cents)}) will be removed and
              everyone’s balances will be recalculated. This can’t be undone.
            </>
          }
          confirmLabel="Delete expense"
          onConfirm={() => deleteExpense(dialog.expense.id)}
          onClose={close}
        />
      )}
      {dialog?.type === "settle" && <SettleModal balance={dialog.balance} onClose={close} />}
      {dialog?.type === "remind" && <ReminderModal balance={dialog.balance} onClose={close} />}
    </div>
  );
}
