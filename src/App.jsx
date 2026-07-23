import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './routes/ProtectedRoute'
import AdminRoute from './routes/AdminRoute'
import MainLayout from './components/layout/MainLayout'

import LoginPage        from './pages/auth/LoginPage'
import DashboardPage    from './pages/dashboard/DashboardPage'
import ProductosPage    from './pages/productos/ProductosPage'
import ProductoForm     from './pages/productos/ProductoForm'
import CategoriasPage   from './pages/categorias/CategoriasPage'
import MarcasPage       from './pages/marcas/MarcasPage'
import MovimientosPage  from './pages/movimientos/MovimientosPage'
import UsuariosPage     from './pages/usuarios/UsuariosPage'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"   element={<DashboardPage />} />
            <Route path="productos"   element={<ProductosPage />} />
            <Route path="productos/nuevo"    element={<AdminRoute><ProductoForm /></AdminRoute>} />
            <Route path="productos/:id/editar" element={<AdminRoute><ProductoForm /></AdminRoute>} />
            <Route path="categorias"  element={<CategoriasPage />} />
            <Route path="marcas"      element={<MarcasPage />} />
            <Route path="movimientos" element={<MovimientosPage />} />
            <Route path="usuarios"    element={<AdminRoute><UsuariosPage /></AdminRoute>} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  )
}
