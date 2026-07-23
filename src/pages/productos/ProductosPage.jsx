import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Pencil, Trash2, AlertTriangle, Package } from 'lucide-react'
import { productosApi, categoriasApi, marcasApi } from '../../api'
import { PageHeader, Spinner, EmptyState, ConfirmDialog, Pagination } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

export default function ProductosPage() {
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [filters, setFilters] = useState({ nombre: '', idCategoria: '', idMarca: '', activo: '' })
  const [page, setPage] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['productos', filters, page],
    queryFn: () => productosApi.listar({
      ...filters,
      idCategoria: filters.idCategoria || undefined,
      idMarca: filters.idMarca || undefined,
      activo: filters.activo !== '' ? filters.activo : undefined,
      page,
      size: 20,
    }),
    select: r => r.data.data,
  })

  const { data: cats } = useQuery({
    queryKey: ['categorias-all'],
    queryFn: () => categoriasApi.listar(),
    select: r => r.data.data,
  })

  const { data: marcas } = useQuery({
    queryKey: ['marcas-all'],
    queryFn: () => marcasApi.listar(),
    select: r => r.data.data,
  })

  const deleteMut = useMutation({
    mutationFn: (id) => productosApi.eliminar(id),
    onSuccess: () => {
      toast.success('Producto desactivado')
      qc.invalidateQueries({ queryKey: ['productos'] })
      setDeleteTarget(null)
    },
    onError: (e) => toast.error(e.response?.data?.error ?? 'Error al eliminar'),
  })

  const handleFilter = (k, v) => {
    setFilters(f => ({ ...f, [k]: v }))
    setPage(0)
  }

  const fmt = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n ?? 0)

  return (
    <div>
      <PageHeader
        title="Productos"
        subtitle="Catálogo de productos e inventario"
        action={isAdmin && (
          <button className="btn-primary" onClick={() => navigate('/productos/nuevo')}>
            <Plus size={16} /> Nuevo producto
          </button>
        )}
      />

      {/* Filtros */}
      <div className="card p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por nombre..."
              value={filters.nombre}
              onChange={e => handleFilter('nombre', e.target.value)}
            />
          </div>
          <select className="input" value={filters.idCategoria} onChange={e => handleFilter('idCategoria', e.target.value)}>
            <option value="">Todas las categorías</option>
            {cats?.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
          <select className="input" value={filters.idMarca} onChange={e => handleFilter('idMarca', e.target.value)}>
            <option value="">Todas las marcas</option>
            {marcas?.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </select>
          <select className="input" value={filters.activo} onChange={e => handleFilter('activo', e.target.value)}>
            <option value="">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </div>
      </div>

      {/* Tabla */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-20"><Spinner size={28} /></div>
        ) : !data?.content?.length ? (
          <EmptyState message="No se encontraron productos" icon={Package} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-th">SKU</th>
                  <th className="table-th">Producto</th>
                  <th className="table-th">Categoría</th>
                  <th className="table-th">Marca</th>
                  <th className="table-th text-right">Stock</th>
                  <th className="table-th text-right">Precio venta</th>
                  <th className="table-th">Estado</th>
                  {isAdmin && <th className="table-th w-20">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.content.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="table-td font-mono text-xs text-gray-500">{p.sku}</td>
                    <td className="table-td font-medium text-gray-900 max-w-xs">
                      <div className="truncate">{p.nombre}</div>
                    </td>
                    <td className="table-td text-gray-500">{p.nombreCategoria}</td>
                    <td className="table-td text-gray-500">{p.nombreMarca ?? '—'}</td>
                    <td className="table-td text-right">
                      <span className={p.bajoStock ? 'text-red-600 font-semibold' : 'text-gray-900'}>
                        {p.stockActual}
                      </span>
                      {p.bajoStock && <AlertTriangle size={13} className="inline ml-1 text-amber-500" />}
                    </td>
                    <td className="table-td text-right font-medium">{fmt(p.precioVenta)}</td>
                    <td className="table-td">
                      {p.activo
                        ? <span className="badge-green">Activo</span>
                        : <span className="badge-gray">Inactivo</span>}
                    </td>
                    {isAdmin && (
                      <td className="table-td">
                        <div className="flex items-center gap-1">
                          <button
                            className="btn-ghost p-1.5"
                            onClick={() => navigate(`/productos/${p.id}/editar`)}
                          ><Pencil size={15} /></button>
                          <button
                            className="btn-ghost p-1.5 text-red-500 hover:bg-red-50"
                            onClick={() => setDeleteTarget(p)}
                          ><Trash2 size={15} /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Desactivar producto"
        message={`¿Desactivar "${deleteTarget?.nombre}"? El producto dejará de aparecer en ventas.`}
      />
    </div>
  )
}
