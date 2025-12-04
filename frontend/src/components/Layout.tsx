import { Outlet, Link, useLocation } from 'react-router-dom'
import { BookOpen, MessageSquare, BarChart3, FolderOpen } from 'lucide-react'

const navItems = [
  { path: '/', label: '首页', icon: BookOpen },
  { path: '/spaces', label: '知识空间', icon: FolderOpen },
  { path: '/chat', label: '问答', icon: MessageSquare },
  { path: '/report', label: '报告', icon: BarChart3 },
]

export default function Layout() {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-primary">PDF智能学习助手</h1>
          <nav className="flex gap-4">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                  location.pathname === path
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t bg-card mt-auto">
        <div className="container mx-auto px-4 py-4 text-center text-muted-foreground text-sm">
          PDF智能学习助手 © 2024
        </div>
      </footer>
    </div>
  )
}
