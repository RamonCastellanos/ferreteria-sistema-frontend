import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Trash2, Tag } from 'lucide-react'
import { categoriasApi } from '../../api'
import { PageHeader, Modal, FormField, Spinner, EmptyState, ConfirmDialog } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

function CategoriaModal({ open, onClose, categoria }) {
  const qc = useQueryClient()
  const isEdit = !!categoria
  const { data: todas } = useQuery({
    queryKey: ['categorias-all'],
    queryFn: () => categoriasApi.listar(),
    select: r => r.data.data,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    values: categoria
      ? { nombre: categoria.nombre, descripcion: categoria.descripcion ?? '', idPadre: categoria.idPadre ?? '', activo: categoria.activo }
      : { nombre: '', descripcion: '', idPadre: '', activo: true }
  })

  const mut = useMutation({
    mutationFn: (data) => {
      const payload = { ...data, idPadre: data.idPadre ? Number(data.idPadre) : null }
      return isEdit ? categoriasApi.actualizar(categoria.id, payload) : categoriasApi.crear(payload)
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Categoría actualizada' : 'Categoría creada')
      qc.invalidateQueries({ queryKey: ['categorias-all'] })
      reset(); onClose()
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Editar categoría' : 'Nueva categoría'} size="sm">
      <form onSubmit={handleSubmit(d => mut.mutate(d))} className="space-y-4">
        <FormField label="Nombre" required error={errors.nombre?.message}>
          <input className={`input ${errors.nombre ? 'input-error' : ''}`}
            {...register('nombre', { required: 'Obligatorio' })} />
        </FormField>
        <FormField label="Descripción">
          <input className="input" {...register('descripcion')} />
        </FormField>
        <FormField label="Categoría padre">
          <select className="input" {...register('idPadre')}>
            <option value="">Sin padre (raíz)</option>
            {todas?.filter(c => c.id !== categoria?.id).map(c =>
              <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </FormField>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="cat-activo" className="w-4 h-4" {...register('activo')} />
          <label htmlFor="cat-activo" className="text-sm text-gray-700">Activa</label>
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

export default function CategoriasPage() {
  const { isAdmin } = useAuth()
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: categorias, isLoading } = useQuery({
    queryKey: ['categorias-all'],
    queryFn: () => categoriasApi.listar(),
    select: r => r.data.data,
  })

  const deleteMut = useMutation({
    mutationFn: id => categoriasApi.eliminar(id),
    onSuccess: () => {
      toast.success('Categoría desactivada')
      qc.invalidateQueries({ queryKey: ['categorias-all'] })
      setDeleteTarget(null)
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })

  const openEdit = (c) => { setEditTarget(c); setModalOpen(true) }
  const openNew  = ()  => { setEditTarget(null); setModalOpen(true) }
  const closeModal = () => { setModalOpen(false); setEditTarget(null) }

  return (
    <div>
      <PageHeader
        title="Categorías"
        subtitle="Organiza los productos por categoría"
        action={isAdmin && (
          <button className="btn-primary" onClick={openNew}><Plus size={16} />Nueva categoría</button>
        )}
      />

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size={28} /></div>
        ) : !categorias?.length ? (
          <EmptyState message="Sin categorías registradas" icon={Tag} />
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">Nombre</th>
                <th className="table-th">Descripción</th>
                <th className="table-th">Categoría padre</th>
                <th className="table-th">Estado</th>
                {isAdmin && <th className="table-th w-24">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {categorias.map(c => (
                <tr key={c.id} className="hover:bg-gray-50">
                  <td className="table-td font-medium">{c.nombre}</td>
                  <td className="table-td text-gray-500">{c.descripcion ?? '—'}</td>
                  <td className="table-td text-gray-500">{c.nombrePadre ?? <span className="badge-blue">Raíz</span>}</td>
                  <td className="table-td">
                    {c.activo ? <span className="badge-green">Activa</span> : <span className="badge-gray">Inactiva</span>}
                  </td>
                  {isAdmin && (
                    <td className="table-td">
                      <div className="flex gap-1">
                        <button className="btn-ghost p-1.5" onClick={() => openEdit(c)}><Pencil size={15} /></button>
                        <button className="btn-ghost p-1.5 text-red-500 hover:bg-red-50" onClick={() => setDeleteTarget(c)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <CategoriaModal open={modalOpen} onClose={closeModal} categoria={editTarget} />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Desactivar categoría"
        message={`¿Desactivar la categoría "${deleteTarget?.nombre}"?`}
      />
    </div>
  )
}
