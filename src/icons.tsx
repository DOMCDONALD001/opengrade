import type { ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  gradebook: (
    <>
      <path d="M6 4.5h9.5A2.5 2.5 0 0 1 18 7v12.5H7.5A2.5 2.5 0 0 1 5 17V6.5A2 2 0 0 1 7 4.5" />
      <path d="M8 9h7M8 12.5h7M8 16h4.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2.2" />
      <path d="M4 9.5h16M8 4v3.2M16 4v3.2M8 13h2.2M11.9 13h2.2M15.8 13H18M8 16.4h2.2M11.9 16.4h2.2" />
    </>
  ),
  attendance: (
    <path d="M10.2 20.5V11.2c0-.7.5-1.2 1.2-1.2h.2c.6 0 1.1.4 1.2 1l.6 3.2 1.2-6.2c.1-.7.7-1.2 1.4-1.2.7 0 1.2.6 1.1 1.3l-.8 6.4h1.6c.9 0 1.6.7 1.6 1.6v4.4M10.2 11.4c0-2.2-1.4-4.4-3.6-4.8-1.5-.3-2.8.8-2.8 2.3v6.2c0 .7.6 1.3 1.3 1.3h1.4" />
  ),
  assignments: (
    <>
      <path d="M8 4.5h6.2L18 8.4V19a1.6 1.6 0 0 1-1.6 1.6H8A1.6 1.6 0 0 1 6.4 19V6.1A1.6 1.6 0 0 1 8 4.5z" />
      <path d="M14 4.6v3.6h3.7M9 12h6M9 15.2h4.5" />
    </>
  ),
  students: (
    <>
      <circle cx="9" cy="8.2" r="2.4" />
      <path d="M4.6 17.8c.4-3 2.1-4.6 4.4-4.6s4 1.6 4.4 4.6" />
      <circle cx="15.6" cy="8.6" r="2.1" />
      <path d="M14.2 13.4c2 .2 3.4 1.6 3.8 4.4" />
    </>
  ),
  groups: (
    <>
      <circle cx="8.2" cy="8.4" r="2.1" />
      <circle cx="15.8" cy="8.4" r="2.1" />
      <circle cx="12" cy="10.2" r="2.2" />
      <path d="M4.8 17.6c.3-2.2 1.6-3.4 3.4-3.4M19.2 17.6c-.3-2.2-1.6-3.4-3.4-3.4M8.6 17.8c.4-2.4 1.8-3.6 3.4-3.6s3 1.2 3.4 3.6" />
    </>
  ),
  lessons: (
    <>
      <path d="M5 6.2h14v12.2H5z" />
      <path d="M5 9.4h14M8.2 6.2v12.2" />
    </>
  ),
  turnins: (
    <>
      <path d="M4.5 13.2h15v6.4H4.5z" />
      <path d="M7 13.2V10h10v3.2M12 4.8v7.2M9.4 9.2 12 12l2.6-2.8" />
    </>
  ),
  tests: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="3" />
      <path d="M8.2 12.2 10.6 14.7 16 9.2" />
    </>
  ),
  reports: (
    <>
      <path d="M7 4.8h10v14.4H7z" />
      <path d="M7 8h10M9.2 4.8v3.2M14.8 4.8v3.2M9 11.2h6M9 14h4.4" />
    </>
  ),
  discussions: (
    <>
      <path d="M4.6 6.2h9.2v6.6H8.2L4.6 15.4z" />
      <path d="M10.6 10.6h8.8v6.4h-3.4L12.4 19.6z" />
    </>
  ),
  comments: <path d="M5 6.2h14v9.2h-5.2L8.2 19.2v-3.8H5z" />,
  files: (
    <>
      <path d="M7.2 4.6h6.4L18 9v10.4H7.2z" />
      <path d="M13.4 4.7v4.4H18" />
    </>
  ),
  seating: (
    <path d="M7.2 20V9.2c0-1 .8-1.8 1.8-1.8h1.1c.7 0 1.3.6 1.3 1.3V12h4.2c1.2 0 2.2 1 2.2 2.2V20M7.2 16.6h10.6M9.4 20v-3.4M16.4 20v-3.4" />
  ),
  submit: (
    <>
      <circle cx="8" cy="8" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="8" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="16" cy="8" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="8" cy="12" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="16" cy="12" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="8" cy="16" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="16" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="16" cy="16" r="1.35" fill="currentColor" stroke="none" />
    </>
  ),
  behavior: (
    <>
      <path d="M12 4.2 20.4 19.2H3.6z" />
      <path d="M12 9.2v5.2M12 16.8v.8" />
    </>
  ),
  settings: (
    <path d="M12 8.4a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zm0-4.2 1.3 2.1 2.4-.3 1.2 2.1-1.6 1.8.6 2.3-2.2.9-1.3 2.1-2.4-.3-1.2-2.1 1.6-1.8-.6-2.3 2.2-.9z" />
  ),
  messages: (
    <>
      <rect x="4" y="6.4" width="16" height="11.2" rx="1.6" />
      <path d="M4.4 7.2 12 12.6 19.6 7.2" />
    </>
  ),
  classes: (
    <>
      <rect x="4.5" y="4.5" width="6.4" height="6.4" rx="1" />
      <rect x="13.1" y="4.5" width="6.4" height="6.4" rx="1" />
      <rect x="4.5" y="13.1" width="6.4" height="6.4" rx="1" />
      <rect x="13.1" y="13.1" width="6.4" height="6.4" rx="1" />
    </>
  ),
  schools: (
    <>
      <path d="M4.6 19.4V10.2L12 5.2l7.4 5v9.2" />
      <path d="M9.2 19.4v-5.2h5.6v5.2" />
    </>
  ),
  dashboard: <path d="M12 19.4A7.4 7.4 0 1 1 19.4 12M12 12l4.6-4.6" />,
  teachers: (
    <>
      <circle cx="12" cy="8" r="2.6" />
      <path d="M6.4 18.8c.6-3.4 2.6-5.2 5.6-5.2s5 1.8 5.6 5.2" />
    </>
  ),
  admins: (
    <>
      <circle cx="12" cy="8.2" r="2.8" />
      <path d="M6 18.8c.7-3.6 2.8-5.4 6-5.4s5.3 1.8 6 5.4" />
    </>
  ),
  standards: (
    <>
      <path d="M6.2 5.2h8.4l3.2 3.2v10.4H6.2z" />
      <path d="M9 11.2h6M9 14.4h4.4" />
    </>
  ),
  periods: (
    <>
      <rect x="4.4" y="5.6" width="15.2" height="13.2" rx="2" />
      <path d="M4.4 9.4h15.2M8 4.6v3M16 4.6v3" />
    </>
  ),
  print: (
    <>
      <path d="M7.2 4.6h9.6v4H7.2zM5.2 8.6h13.6v7.2H16v-2.4H8v2.4H5.2zM8 15.8h8V19.4H8z" />
    </>
  ),
  home: (
    <path d="M4.6 11.4 12 5.2l7.4 6.2V19.2H4.6zM9.4 19.2v-5.2h5.2v5.2" />
  ),
}

export type IconName = keyof typeof paths

export function NavIcon({ name, className }: { name: string; className?: string }) {
  const body = paths[name] || paths.files
  return (
    <svg className={`nav-svg ${className || ''}`} viewBox="0 0 24 24" aria-hidden>
      {body}
    </svg>
  )
}

export function Alert({
  kind = 'info',
  children,
}: {
  kind?: 'info' | 'warn' | 'ok' | 'err'
  children: ReactNode
}) {
  const mark = kind === 'ok' ? '✓' : kind === 'info' ? '?' : '!'
  return (
    <div className={`og-alert ${kind}`} role="status">
      <span className="og-alert-ico">{mark}</span>
      <div>{children}</div>
    </div>
  )
}
