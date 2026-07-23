import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  LayoutDashboard, Package, Tag, Bookmark,
  ArrowLeftRight, Users, LogOut, Menu, X, Wrench, AlertTriangle
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { to: '/dashboard',   label: 'Dashboard',    icon: LayoutDashboard, roles: ['ADMIN','USER'] },
  { to: '/productos',   label: 'Productos',    icon: Package,          roles: ['ADMIN','USER'] },
  { to: '/categorias',  label: 'Categorías',   icon: Tag,              roles: ['ADMIN','USER'] },
  { to: '/marcas',      label: 'Marcas',       icon: Bookmark,         roles: ['ADMIN','USER'] },
  { to: '/movimientos', label: 'Movimientos',  icon: ArrowLeftRight,   roles: ['ADMIN','USER'] },
  { to: '/usuarios',    label: 'Usuarios',     icon: Users,            roles: ['ADMIN'] },
]

export default function MainLayout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const visible = navItems.filter(n => n.roles.includes(user?.rol))

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside className={clsx(
        'flex flex-col bg-gray-900 text-white transition-all duration-300 shrink-0',
        sidebarOpen ? 'w-60' : 'w-16'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-700">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center shrink-0">
            <Wrench size={16} className="text-white" />
          </div>
          {sidebarOpen && (
            <span className="font-bold text-sm leading-tight">
              Ferretería<br/><span className="text-brand-400 text-xs font-normal">Inventario</span>
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {visible.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              )}
            >
              <Icon size={18} className="shrink-0" />
              {sidebarOpen && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-gray-700 p-3">
          {sidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-xs font-bold shrink-0">
                {user?.nombre?.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.nombre}</p>
                <p className="text-xs text-gray-400">{isAdmin ? 'Administrador' : 'Usuario'}</p>
              </div>
              <button onClick={handleLogout} className="text-gray-400 hover:text-white p-1">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button onClick={handleLogout} className="w-full flex justify-center text-gray-400 hover:text-white py-1">
              <LogOut size={16} />
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-4 shrink-0">
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className="text-gray-500 hover:text-gray-900 p-1 rounded"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="flex-1" />
          <span className={clsx(
            'text-xs font-semibold px-2 py-1 rounded',
            isAdmin ? 'bg-brand-100 text-brand-700' : 'bg-blue-100 text-blue-700'
          )}>
            {isAdmin ? 'ADMIN' : 'USUARIO'}
          </span>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
