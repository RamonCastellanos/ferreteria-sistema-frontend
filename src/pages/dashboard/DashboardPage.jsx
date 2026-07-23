import { useQuery } from '@tanstack/react-query'
import { Package, Tag, Bookmark, AlertTriangle, ArrowLeftRight, Users } from 'lucide-react'
import { productosApi, categoriasApi, marcasApi, movimientosApi } from '../../api'
import { StatCard, PageHeader, Spinner, EmptyState } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

export default function DashboardPage() {
  const { isAdmin } = useAuth()

  const { data: productosPage, isLoading: loadP } = useQuery({
    queryKey: ['productos-dashboard'],
    queryFn: () => productosApi.listar({ size: 1, activo: true }),
    select: r => r.data.data,
  })

  const { data: bajoStock, isLoading: loadBS } = useQuery({
    queryKey: ['bajo-stock'],
    queryFn: () => productosApi.bajoStock(),
    select: r => r.data.data,
  })

  const { data: categorias, isLoading: loadC } = useQuery({
    queryKey: ['categorias-all'],
    queryFn: () => categoriasApi.listar(),
    select: r => r.data.data,
  })

  const { data: marcas, isLoading: loadM } = useQuery({
    queryKey: ['marcas-all'],
    queryFn: () => marcasApi.listar(),
    select: r => r.data.data,
  })

  const { data: movPage } = useQuery({
    queryKey: ['movimientos-hoy'],
    queryFn: () => movimientosApi.listar({ size: 5 }),
    select: r => r.data.data,
  })

  const loading = loadP || loadBS || loadC || loadM

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Resumen del sistema de inventario" />

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size={32} /></div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              label="Productos activos"
              value={productosPage?.totalElements ?? 0}
              icon={Package}
              color="brand"
            />
            <StatCard
              label="Bajo stock"
              value={bajoStock?.length ?? 0}
              icon={AlertTriangle}
              color={bajoStock?.length > 0 ? 'amber' : 'green'}
            />
            <StatCard
              label="Categorías"
              value={categorias?.length ?? 0}
              icon={Tag}
              color="blue"
            />
            <StatCard
              label="Marcas"
              value={marcas?.length ?? 0}
              icon={Bookmark}
              color="green"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bajo stock */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-500" />
                Productos con bajo stock
              </h3>
              {!bajoStock?.length ? (
                <EmptyState message="Todos los productos tienen stock suficiente" />
              ) : (
                <div className="space-y-2">
                  {bajoStock.slice(0, 8).map(p => (
                    <div key={p.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{p.nombre}</p>
                        <p className="text-xs text-gray-400">{p.sku}</p>
                      </div>
                      <div className="text-right">
                        <span className="badge-red">{p.stockActual} / {p.stockMinimo} mín</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Últimos movimientos */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <ArrowLeftRight size={16} className="text-brand-600" />
                Últimos movimientos
              </h3>
              {!movPage?.content?.length ? (
                <EmptyState message="Sin movimientos recientes" />
              ) : (
                <div className="space-y-2">
                  {movPage.content.slice(0, 7).map(m => (
                    <div key={m.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{m.nombreProducto}</p>
                        <p className="text-xs text-gray-400">{new Date(m.createdAt).toLocaleString('es-MX')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={
                          m.tipoMovimiento === 'ENTRADA' ? 'badge-green' :
                          m.tipoMovimiento === 'SALIDA'  ? 'badge-red' : 'badge-blue'
                        }>
                          {m.tipoMovimiento}
                        </span>
                        <span className="text-sm font-semibold text-gray-700">{m.cantidad}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
