import type { SVGProps } from "react";

export type IconName =
  | "activity"
  | "agents"
  | "analytics"
  | "arrow"
  | "calendar"
  | "command"
  | "compute"
  | "content"
  | "database"
  | "document"
  | "knowledge"
  | "leads"
  | "menu"
  | "research"
  | "sales"
  | "search"
  | "settings"
  | "spark"
  | "tasks"
  | "tools"
  | "x";

const paths: Record<IconName, React.ReactNode> = {
  activity: <><path d="M4 12h3l2-6 4 12 2-6h5" /></>,
  agents: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 4 5" /></>,
  analytics: <><path d="M4 19V9M10 19V5M16 19v-7M22 19V3" /></>,
  arrow: <><path d="m9 18 6-6-6-6" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  command: <><path d="M9 6h6M9 18h6M6 9v6M18 9v6" /><rect x="3" y="3" width="18" height="18" rx="5" /></>,
  compute: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3M8 9h8v6H8z" /></>,
  content: <><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" /></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7" /></>,
  document: <><path d="M6 2h8l4 4v16H6zM14 2v5h5M9 12h6M9 16h6" /></>,
  knowledge: <><circle cx="12" cy="12" r="3" /><circle cx="5" cy="6" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="5" cy="18" r="2" /><circle cx="19" cy="18" r="2" /><path d="m7 7.5 3 2.5m4 0 3-2.5m-10 9 3-2.5m4 0 3 2.5" /></>,
  leads: <><path d="M4 6h16M7 12h10M10 18h4" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  research: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5" /></>,
  sales: <><path d="M4 18V9l8-5 8 5v9M2 20h20M9 20v-6h6v6" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  spark: <><path d="m12 2 1.6 5.4L19 9l-5.4 1.6L12 16l-1.6-5.4L5 9l5.4-1.6L12 2ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  tasks: <><path d="m4 7 2 2 4-4M12 7h8M4 15l2 2 4-4M12 15h8" /></>,
  tools: <><path d="M14 6.5a4 4 0 0 0-5.2 5.2L3 17.5 6.5 21l5.8-5.8A4 4 0 0 0 17.5 10l-2.7 2.7-3.5-3.5L14 6.5Z" /></>,
  x: <><path d="m6 6 12 12M18 6 6 18" /></>,
};

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}

export function FusionMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 3 34.7 11.5v17L20 37 5.3 28.5v-17L20 3Z" fill="currentColor" opacity=".15" />
      <path d="M20 4.5 33.4 12.2v15.6L20 35.5 6.6 27.8V12.2L20 4.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M13 13h15l-2.7 4.5H18v3h5.5l-2.7 4.5H18v7h-5V13Z" fill="currentColor" />
    </svg>
  );
}
