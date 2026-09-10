import type { ReactNode } from 'react'
import AppShell from '@/components/shell/AppShell'

// The app surfaces (dashboard + the four workspaces) live under this route group
// so they get the sidebar shell. The marketing landing at `/` uses only the root
// layout (no shell).
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>
}
