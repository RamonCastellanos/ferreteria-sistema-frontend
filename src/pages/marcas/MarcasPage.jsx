import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Trash2, Bookmark } from 'lucide-react'
import { marcasApi } from '../../api'
import { PageHeader, Modal, FormField, Spinner, EmptyState, ConfirmDialog } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

function MarcaModal({ open, onClose, marca }) {
  const qc = useQueryClient()
  const isEdit = !!marca
  const { register, handleSubmit, formState: { errors } } = useForm({
    values: marca
      ? { nombre: marca.nombre, paisOrigen: marca.paisOrigen ?? '', activo: marca.activo }
      : { nombre: '', paisOrigen: '', activo: true }
  })
  const mut = useMutation({
    mutationFn: d => isEdit ? marcasApi.actualizar(marca.id, d) : marcasApi.crear(d),
    onSuccess: () => {
      toast.success(isEdit ? 'Marca actualizada' : 'Marca creada')
      qc.invalidateQueries({ queryKey: ['marcas-all'] })
      onClose()
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })
  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Editar marca' : 'Nueva marca'} size="sm">
      <form onSubmit={handleSubmit(d => mut.mutate(d))} className="space-y-4">
        <FormField label="Nombre" required error={errors.nombre?.message}>
          <input className={`input ${errors.nombre ? 'input-error' : ''}`}
            {...register('nombre', { required: 'Obligatorio' })} />
        </FormField>
        <FormField label="País de origen">
          <input className="input" placeholder="México" {...register('paisOrigen')} />
        </FormField>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="marca-activo" className="w-4 h-4" {...register('activo')} />
          <label htmlFor="marca-activo" className="text-sm text-gray-700">Activa</label>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={mut.isPending}>
            {mut.isPending ? <Spinner size={16} /> : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function MarcasPage() {
  const { isAdmin } = useAuth()
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: marcas, isLoading } = useQuery({
    queryKey: ['marcas-all'],
    queryFn: () => marcasApi.listar(),
    select: r => r.data.data,
  })

  const deleteMut = useMutation({
    mutationFn: id => marcasApi.eliminar(id),
    onSuccess: () => {
      toast.success('Marca desactivada')
      qc.invalidateQueries({ queryKey: ['marcas-all'] })
      setDeleteTarget(null)
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })

  return (
    <div>
      <PageHeader
        title="Marcas"
        subtitle="Marcas y fabricantes de productos"
        action={isAdmin && (
          <button className="btn-primary" onClick={() => { setEditTarget(null); setModalOpen(true) }}>
            <Plus size={16} /> Nueva marca
          </button>
        )}
      />
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size={28} /></div>
        ) : !marcas?.length ? (
          <EmptyState message="Sin marcas registradas" icon={Bookmark} />
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">Nombre</th>
                <th className="table-th">País de origen</th>
                <th className="table-th">Estado</th>
                {isAdmin && <th className="table-th w-24">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {marcas.map(m => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className="table-td font-medium">{m.nombre}</td>
                  <td className="table-td text-gray-500">{m.paisOrigen ?? '—'}</td>
                  <td className="table-td">
                    {m.activo ? <span className="badge-green">Activa</span> : <span className="badge-gray">Inactiva</span>}
                  </td>
                  {isAdmin && (
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button className="btn-ghost p-1.5" onClick={() => { setEditTarget(m); setModalOpen(true) }}><Pencil size={15} /></button>
                        <button className="btn-ghost p-1.5 text-red-500 hover:bg-red-50" onClick={() => setDeleteTarget(m)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <MarcaModal open={modalOpen} onClose={() => { setModalOpen(false); setEditTarget(null) }} marca={editTarget} />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Desactivar marca"
        message={`¿Desactivar la marca "${deleteTarget?.nombre}"?`}
      />
    </div>
  )
}
