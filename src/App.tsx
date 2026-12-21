import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import Sidebar from './components/Sidebar'
import TopNav from './components/TopNav'
import Login from './pages/Login'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Leads = lazy(() => import('./pages/Leads'))
const Pipeline = lazy(() => import('./pages/Pipeline'))
const Contacts = lazy(() => import('./pages/Contacts'))
const ProjectManagement = lazy(() => import('./pages/ProjectManagement'))
const AIAssistant = lazy(() => import('./pages/AIAssistant'))
const Reports = lazy(() => import('./pages/Reports'))
const Settings = lazy(() => import('./pages/Settings'))
const Meetings = lazy(() => import('./pages/Meetings'))
const Tasks = lazy(() => import('./pages/Tasks'))
const Expenses = lazy(() => import('./pages/Expenses'))
const Invoices = lazy(() => import('./pages/Invoices'))
const Payments = lazy(() => import('./pages/Payments'))
const TeamManagement = lazy(() => import('./pages/TeamManagement'))
const Designations = lazy(() => import('./pages/Designations'))
const RolesPermissions = lazy(() => import('./pages/RolesPermissions'))
const UsersManagement = lazy(() => import('./pages/UsersManagement'))
const Services = lazy(() => import('./pages/Services'))
const Portfolio = lazy(() => import('./pages/Portfolio'))
const Clients = lazy(() => import('./pages/Clients'))
const Notifications = lazy(() => import('./pages/Notifications'))

function PageSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading module">
      <div className="h-8 w-56 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-24 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
        <div className="h-24 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
        <div className="h-24 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
        <div className="h-24 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
      </div>
      <div className="h-72 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]" />
    </div>
  )
}

import api, { clearAuthStorage, getStoredToken } from './utils/api'
import { hasModulePermission, isAdminRole, RolePermissionMatrix } from './utils/rbac'
import { UserProvider } from './UserContext'

export type ThemeMode = 'light' | 'dark' | 'system'

export type Page =
  | 'dashboard'
  | 'leads'
  | 'contacts'
  | 'pipeline'
  | 'meetings'
  | 'tasks'
  | 'projects'
  | 'ai'
  | 'notifications'
  | 'reports'
  | 'settings'
  | 'agent-requirements'
  | 'agent-scoring'
  | 'agent-meetings'
  | 'agent-negotiation'
  | 'agent-proposals'
  | 'agent-planning'
  | 'agent-tasks'
  | 'agent-team'
  | 'agent-progress'
  | 'agent-deployment'
  | 'agent-maintenance'
  | 'clients'
  | 'projects-all'
  | 'projects-active'
  | 'projects-completed'
  | 'expenses'
  | 'invoice'
  | 'payment'
  | 'team-management'
  | 'designation'
  | 'roles-permissions'
  | 'users'
  | 'services'
  | 'portfolio'
export default function App() {
  // Always require fresh Sign-In on every full browser load / refresh
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [activePage, setActivePage] = useState<Page>('dashboard')
  const [previousPage, setPreviousPage] = useState<Page>('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true))
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('nexora_theme_preference')
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved
    } catch { /* ignore */ }
    return 'light'
  })
  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false
  )
  const darkMode = themeMode === 'system' ? systemPrefersDark : themeMode === 'dark'
  const [rbacPermissions, setRbacPermissions] = useState<RolePermissionMatrix | null>(null)
  const [userRole, setUserRole] = useState<string>('ADMIN')
  const [unreadNotifications, setUnreadNotifications] = useState<number>(0)
  const isAdmin = isAdminRole(userRole)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('nexora_theme_preference', themeMode)
    } catch { /* ignore */ }
    const resolved = darkMode ? 'dark' : 'light'
    document.documentElement.dataset.theme = resolved
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [themeMode, darkMode])

  const handleToggleDark = () => {
    setThemeMode((prev) => {
      const currentlyDark = prev === 'system' ? systemPrefersDark : prev === 'dark'
      return currentlyDark ? 'light' : 'dark'
    })
  }

  // On full browser load / refresh: revoke this browser's session token and clear auth storage
  // so no stale credentials survive and the user must sign in again.
  useEffect(() => {
    const existingRefresh = getStoredToken('refreshToken')
    const existingAccess = getStoredToken('accessToken')
    if (existingRefresh || existingAccess) {
      api.post('/auth/logout', { refreshToken: existingRefresh }).catch(() => {})
      clearAuthStorage()
    }

    const onForcedLogout = () => {
      setRbacPermissions(null)
      setIsAuthenticated(false)
      setActivePage('dashboard')
      setPreviousPage('dashboard')
    }
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        clearAuthStorage()
        onForcedLogout()
      }
    }

    window.addEventListener('auth:logout', onForcedLogout)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('auth:logout', onForcedLogout)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])

  const navigateTo = useCallback((next: Page) => {
    setActivePage((prev) => {
      if (prev !== next && next === 'settings') {
        setPreviousPage(prev)
      }
      return next
    })
  }, [])

  const handleLogout = useCallback(() => {
    api.post('/auth/logout', { refreshToken: getStoredToken('refreshToken') }).catch(() => {})
    clearAuthStorage()
    window.dispatchEvent(new Event('auth:logout'))
    setRbacPermissions(null)
    setIsAuthenticated(false)
    setActivePage('dashboard')
    setPreviousPage('dashboard')
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', '/')
    }
  }, [])

  const refreshUnreadNotifications = useCallback(() => {
    if (!isAuthenticated || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
    api.get('/modules/notifications')
      .then((res) => {
        const raw: any[] = res.data?.data || [];
        const seen = new Set<string>();
        let unread = 0;
        for (const n of raw) {
          const key = `${n.title}-${n.message || ''}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (!n.read) unread += 1;
        }
        setUnreadNotifications(unread);
      })
      .catch(() => { /* ignore */ });
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchMyPerms = () => {
      api.get('/admin/roles/my-permissions')
        .then((res) => {
          if (res.data?.success && res.data?.data) {
            setRbacPermissions(res.data.data.permissions || null);
            const resolvedRole = res.data.data.rawRole || res.data.data.role || 'ADMIN';
            setUserRole(resolvedRole);
            if (!isAdminRole(resolvedRole)) {
              setActivePage((prev) => (prev === 'dashboard' ? 'tasks' : prev));
            }
          }
        })
        .catch(() => { /* fallback to open defaults */ });
    };
    fetchMyPerms();
    refreshUnreadNotifications();
    window.addEventListener('rbac:updated', fetchMyPerms);
    return () => window.removeEventListener('rbac:updated', fetchMyPerms);
  }, [isAuthenticated, refreshUnreadNotifications]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const onUpdated = () => refreshUnreadNotifications();
    window.addEventListener('notifications:updated', onUpdated);
    window.addEventListener('focus', onUpdated);
    document.addEventListener('visibilitychange', onUpdated);
    const timer = window.setInterval(onUpdated, 15000);
    return () => {
      window.removeEventListener('notifications:updated', onUpdated);
      window.removeEventListener('focus', onUpdated);
      document.removeEventListener('visibilitychange', onUpdated);
      window.clearInterval(timer);
    };
  }, [isAuthenticated, refreshUnreadNotifications]);

  const pageModuleMap: Partial<Record<Page, string>> = {
    leads: 'Leads',
    contacts: 'Contacts',
    clients: 'Client Management',
    meetings: 'Meetings',
    tasks: 'Tasks',
    projects: 'Projects',
    'projects-all': 'Projects',
    'projects-active': 'Projects',
    'projects-completed': 'Projects',
    expenses: 'Expenses',
    invoice: 'Invoice',
    payment: 'Payment',
    ai: 'AI Assistant',
    notifications: 'Notifications',
    reports: 'Analytics Dashboard',
    services: 'Services',
    portfolio: 'Portfolio',
    'team-management': 'Team Management',
    designation: 'Designation',
    'roles-permissions': 'Roles & Permission',
    users: 'Users',
    settings: 'Settings',
  };

  const renderActivePage = () => {
    switch (activePage) {
      case 'dashboard': return <Dashboard onNavigate={setActivePage} userRole={userRole} />
      case 'leads': return <Leads onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'contacts': return <Contacts onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'pipeline': return <Pipeline />
      case 'meetings': return <Meetings onNavigate={setActivePage} />
      case 'tasks': return <Tasks onNavigate={setActivePage} />
      case 'projects':
      case 'projects-all': return <ProjectManagement defaultCategory="all" onNavigate={setActivePage} />
      case 'projects-active': return <ProjectManagement defaultCategory="active" onNavigate={setActivePage} />
      case 'projects-completed': return <ProjectManagement defaultCategory="completed" onNavigate={setActivePage} />
      case 'ai': return <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'notifications': return <Notifications onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'reports': return <Reports onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'settings': return <Settings onLogout={handleLogout} themeMode={themeMode} onSetThemeMode={setThemeMode} />
      case 'agent-requirements':
      case 'agent-scoring': return <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="CRM Intelligence" />
      case 'agent-meetings': return <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Meeting Intelligence" />
      case 'agent-negotiation':
      case 'agent-proposals':
      case 'agent-maintenance': return <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Business Recommendations" />
      case 'agent-planning':
      case 'agent-tasks':
      case 'agent-team':
      case 'agent-deployment': return <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Project Intelligence" />
      case 'agent-progress': return <AIAssistant onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} initialCategory="Business Intelligence" />
      case 'clients': return <Clients onNavigate={setActivePage} rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'expenses': return <Expenses />
      case 'invoice': return <Invoices />
      case 'payment': return <Payments />
      case 'team-management': return <TeamManagement rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'designation': return <Designations rbacPermissions={rbacPermissions} userRole={userRole} onNavigate={setActivePage} />
      case 'roles-permissions': return <RolesPermissions />
      case 'users': return <UsersManagement rbacPermissions={rbacPermissions} userRole={userRole} />
      case 'services': return <Services onNavigate={setActivePage} />
      case 'portfolio': return <Portfolio />
      default: return <Dashboard onNavigate={setActivePage} userRole={userRole} />
    }
  }

  if (!isAuthenticated) {
    return (
      <Login
        onLogin={() => setIsAuthenticated(true)}
        darkMode={darkMode}
        onToggleDark={handleToggleDark}
      />
    )
  }

  return (
    <UserProvider>
      <div className={`min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] font-sans flex overflow-x-hidden ${darkMode ? 'dark' : ''}`}>
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px] z-40 md:hidden"
            aria-hidden="true"
          />
        )}
        <Sidebar
          activePage={activePage}
          onNavigate={(p) => {
            navigateTo(p)
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              setSidebarOpen(false)
            }
          }}
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((p) => !p)}
          darkMode={darkMode}
          unreadNotifications={unreadNotifications}
          isAdmin={isAdmin}
          onLogout={handleLogout}
        />
        <div
          className={`flex-1 flex flex-col min-w-0 transition-[margin] duration-300 ease-out ${sidebarOpen ? 'md:ml-[260px] ml-0' : 'md:ml-[74px] ml-0'}`}
        >
          <TopNav
            activePage={activePage}
            previousPage={previousPage}
            darkMode={darkMode}
            themeMode={themeMode}
            onSetThemeMode={setThemeMode}
            onToggleDark={handleToggleDark}
            onMenuToggle={() => setSidebarOpen((p) => !p)}
            onNavigate={navigateTo}
            onLogout={handleLogout}
          />
          <main className="flex-1 p-4 sm:p-6 overflow-y-auto min-h-0">
            <div className="page-enter max-w-[1600px] mx-auto" key={activePage}>
              {pageModuleMap[activePage] && !hasModulePermission(rbacPermissions, userRole, pageModuleMap[activePage]!, 'view') ? (
                <div className="rounded-2xl border border-[var(--color-danger)]/30 bg-[var(--bg-card)] p-10 text-center max-w-xl mx-auto mt-12 shadow-[var(--shadow-md)]">
                  <h2 className="text-lg font-bold text-[var(--color-danger)]">Access Restricted by Role Policy</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-2">
                    Your assigned role ({userRole}) does not have permission to view <strong>{pageModuleMap[activePage]}</strong>. Contact an Admin to update Roles &amp; Permissions.
                  </p>
                </div>
              ) : (
                <Suspense fallback={<PageSkeleton />}>
                  {renderActivePage()}
                </Suspense>
              )}
            </div>
          </main>
        </div>
      </div>
    </UserProvider>
  )
}

