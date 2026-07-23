import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, ArrowLeftRight } from 'lucide-react'
import { movimientosApi, productosApi } from '../../api'
import { PageHeader, Modal, FormField, Spinner, EmptyState, Pagination } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const TIPO_LABELS = { ENTRADA: 'badge-green', SALIDA: 'badge-red', AJUSTE: 'badge-blue' }

function MovimientoModal({ open, onClose }) {
  const qc = useQueryClient()
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const { data: productos } = useQuery({
    queryKey: ['productos-activos'],
    queryFn: () => productosApi.listar({ activo: true, size: 200 }),
    select: r => r.data.data?.content ?? [],
  })

  const mut = useMutation({
    mutationFn: data => movimientosApi.registrar({
      ...data,
      idProducto: Number(data.idProducto),
      cantidad: Number(data.cantidad),
    }),
    onSuccess: () => {
      toast.success('Movimiento registrado')
      qc.invalidateQueries({ queryKey: ['movimientos'] })
      qc.invalidateQueries({ queryKey: ['productos'] })
      qc.invalidateQueries({ queryKey: ['bajo-stock'] })
      reset(); onClose()
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })

  return (
    <Modal open={open} onClose={onClose} title="Registrar movimiento" size="sm">
      <form onSubmit={handleSubmit(d => mut.mutate(d))} className="space-y-4">
        <FormField label="Producto" required error={errors.idProducto?.message}>
          <select className={`input ${errors.idProducto ? 'input-error' : ''}`}
            {...register('idProducto', { required: 'Obligatorio' })}>
            <option value="">Seleccionar producto</option>
            {productos?.map(p => (
              <option key={p.id} value={p.id}>{p.nombre} — Stock: {p.stockActual}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Tipo de movimiento" required error={errors.tipoMovimiento?.message}>
          <select className={`input ${errors.tipoMovimiento ? 'input-error' : ''}`}
            {...register('tipoMovimiento', { required: 'Obligatorio' })}>
            <option value="">Seleccionar</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SALIDA">Salida</option>
            <option value="AJUSTE">Ajuste</option>
          </select>
        </FormField>
        <FormField label="Cantidad" required error={errors.cantidad?.message}>
          <input type="number" min="1" className={`input ${errors.cantidad ? 'input-error' : ''}`}
            {...register('cantidad', { required: 'Obligatorio', min: { value: 1, message: 'Mínimo 1' } })} />
        </FormField>
        <FormField label="Motivo">
          <input className="input" placeholder="Razón del movimiento"
            {...register('motivo')} />
        </FormField>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={mut.isPending}>
            {mut.isPending ? <Spinner size={16} /> : 'Registrar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function MovimientosPage() {
  const { isAdmin } = useAuth()
  const [modalOpen, setModalOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [tipoFilter, setTipoFilter] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['movimientos', page, tipoFilter],
    queryFn: () => movimientosApi.listar({
      page,
      size: 20,
      tipo: tipoFilter || undefined,
    }),
    select: r => r.data.data,
  })

  const fmt = (d) => new Date(d).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })

  return (
    <div>
      <PageHeader
        title="Movimientos de inventario"
        subtitle="Entradas, salidas y ajustes de stock"
        action={isAdmin && (
          <button className="btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Registrar movimiento
          </button>
        )}
      />

      {/* Filtro */}
      <div className="card p-4 mb-5">
        <div className="flex gap-3 items-center">
          <label className="text-sm text-gray-600 font-medium">Tipo:</label>
          {['', 'ENTRADA', 'SALIDA', 'AJUSTE'].map(t => (
            <button
              key={t}
              onClick={() => { setTipoFilter(t); setPage(0) }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                tipoFilter === t
                  ? 'bg-brand-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >{t || 'Todos'}</button>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size={28} /></div>
        ) : !data?.content?.length ? (
          <EmptyState message="Sin movimientos registrados" icon={ArrowLeftRight} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-th">Fecha</th>
                  <th className="table-th">SKU</th>
                  <th className="table-th">Producto</th>
                  <th className="table-th">Tipo</th>
                  <th className="table-th text-right">Cantidad</th>
                  <th className="table-th text-right">Stock ant.</th>
                  <th className="table-th text-right">Stock nuevo</th>
                  <th className="table-th">Motivo</th>
                  <th className="table-th">Usuario</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.content.map(m => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="table-td text-xs text-gray-500 whitespace-nowrap">{fmt(m.createdAt)}</td>
                    <td className="table-td font-mono text-xs text-gray-400">{m.skuProducto}</td>
                    <td className="table-td font-medium max-w-xs"><div className="truncate">{m.nombreProducto}</div></td>
                    <td className="table-td">
                      <span className={TIPO_LABELS[m.tipoMovimiento]}>{m.tipoMovimiento}</span>
                    </td>
                    <td className="table-td text-right font-semibold">{m.cantidad}</td>
                    <td className="table-td text-right text-gray-400">{m.stockAnterior}</td>
                    <td className="table-td text-right font-medium text-gray-900">{m.stockNuevo}</td>
                    <td className="table-td text-gray-500 max-w-xs"><div className="truncate">{m.motivo ?? '—'}</div></td>
                    <td className="table-td text-gray-500">{m.nombreUsuario}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} />
      <MovimientoModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  )
}
