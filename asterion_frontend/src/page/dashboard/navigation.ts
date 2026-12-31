import { CalendarDays, ClipboardCheck, Users, type LucideIcon } from "lucide-react";
import auditLogIcon from "@assets/Audit_log_icon.png";
import knowledgeLibraryIcon from "@assets/Knowledge_library_icon.png";
import overviewIcon from "@assets/Overview_icon.png";
import permissionsIcon from "@assets/Permissions_icon.png";
import reviewQueueIcon from "@assets/Review_queue_icon.png";

export type NavigationItem = {
  label: string;
  href: string;
  icon?: string;
  iconComponent?: LucideIcon;
  adminOnly?: boolean;
  project_managerOnly?: boolean;
  roles?: string[];
  active?: boolean;
};

// navigationGroups is an array of objects representing the navigation groups and their corresponding items for the dashboard navigation menu. Each group has a label and an array of items, where each item has a label, href, icon, and an optional active property indicating if the item is currently active.
export const navigationGroups: { label: string; items: NavigationItem[] }[] = [

  {
    label: "Workspace",
    items: [
      { label: "Overview", href: "/dashboard", icon: overviewIcon },
      { label: "Knowledge library", href: "/dashboard/knowledge-library", icon: knowledgeLibraryIcon },
      { label: "Field inspections", href: "/dashboard/inspections", iconComponent: ClipboardCheck, roles: ["admin", "engineer", "project-manager", "knowledge-steward"] },
      { label: "Project team", href: "/dashboard/project-members", iconComponent: Users, project_managerOnly: true },
      { label: "Special requests", href: "/dashboard/special-request", icon: reviewQueueIcon, project_managerOnly: true, },
      { label: "Reservations", href: "/dashboard/reservations", iconComponent: CalendarDays, project_managerOnly: true },
      { label: "Review queue", href: "/dashboard/review", icon: reviewQueueIcon, project_managerOnly: true },
    ],
  },
  {
    label: "Governance",
    items: [
      {
        label: "Users",
        href: "/dashboard/users",
        iconComponent: Users,
        adminOnly: true,
      },
      {
        label: "Permissions",
        href: "/dashboard/permissions",
        icon: permissionsIcon,
        adminOnly: true,
      },
      { label: "Audit log", href: "/dashboard/audit-log", icon: auditLogIcon, roles: ["admin", "project-manager", "knowledge-steward"] },
    ],
  },
];


// projectMetrics is an array of objects representing the metrics for a project. Each object contains a value, label, and detail describing the metric.
export const projectMetrics = [
  { value: "06", label: "Published resources", detail: "Visible in this project" },
  { value: "02", label: "Reviews in progress", detail: "Includes 1 escalated item" },
  { value: "03", label: "Signed inspections", detail: "Original records retained" },
];

// workQueue is an array of objects representing tasks in the work queue. Each object contains a title, detail, status, and tone describing the task.
export const workQueue = [
  {
    title: "Resolve conflicting review decisions",
    detail: "DOC-018 · Pump alignment procedure v3.2",
    status: "Escalated",
    tone: "escalated",
  },
  {
    title: "Assess a withdrawal request",
    detail: "DOC-047 · Training appendix",
    status: "Pending",
    tone: "pending",
  },
  {
    title: "Check a client authorisation renewal",
    detail: "North Quay Retrofit · Due 28 Dec",
    status: "Due soon",
    tone: "due",
  },
];

export const auditEvents = [
  { title: "Reviews escalated", detail: "DOC-018 · Today, 10:42" },
  { title: "Inspection signed", detail: "INS-042 · 23 Dec, 15:21" },
  { title: "Discovery listing withdrawn", detail: "DOC-064 · 22 Dec, 09:14" },
];