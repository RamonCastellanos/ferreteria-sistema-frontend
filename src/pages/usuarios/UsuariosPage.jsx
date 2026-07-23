import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Trash2, Users } from 'lucide-react'
import { usuariosApi } from '../../api'
import { PageHeader, Modal, FormField, Spinner, EmptyState, ConfirmDialog } from '../../components/ui'
import toast from 'react-hot-toast'

function UsuarioModal({ open, onClose, usuario }) {
  const qc = useQueryClient()
  const isEdit = !!usuario
  const { register, handleSubmit, formState: { errors } } = useForm({
    values: usuario
      ? { nombre: usuario.nombre, email: usuario.email, password: '', rol: usuario.rol, activo: usuario.activo }
      : { nombre: '', email: '', password: '', rol: 'USER', activo: true }
  })
  const mut = useMutation({
    mutationFn: d => isEdit ? usuariosApi.actualizar(usuario.id, d) : usuariosApi.crear(d),
    onSuccess: () => {
      toast.success(isEdit ? 'Usuario actualizado' : 'Usuario creado')
      qc.invalidateQueries({ queryKey: ['usuarios-all'] })
      onClose()
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })
  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Editar usuario' : 'Nuevo usuario'} size="sm">
      <form onSubmit={handleSubmit(d => mut.mutate(d))} className="space-y-4">
        <FormField label="Nombre completo" required error={errors.nombre?.message}>
          <input className={`input ${errors.nombre ? 'input-error' : ''}`}
            {...register('nombre', { required: 'Obligatorio' })} />
        </FormField>
        <FormField label="Email" required error={errors.email?.message}>
          <input type="email" className={`input ${errors.email ? 'input-error' : ''}`}
            disabled={isEdit}
            {...register('email', { required: 'Obligatorio' })} />
        </FormField>
        <FormField label={isEdit ? 'Nueva contraseña (dejar vacío para no cambiar)' : 'Contraseña'} error={errors.password?.message}>
          <input type="password" className={`input ${errors.password ? 'input-error' : ''}`}
            {...register('password', {
              required: isEdit ? false : 'Obligatorio',
              minLength: { value: 6, message: 'Mínimo 6 caracteres' }
            })} />
        </FormField>
        <FormField label="Rol" required>
          <select className="input" {...register('rol', { required: true })}>
            <option value="USER">Usuario</option>
            <option value="ADMIN">Administrador</option>
          </select>
        </FormField>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="usr-activo" className="w-4 h-4" {...register('activo')} />
          <label htmlFor="usr-activo" className="text-sm text-gray-700">Activo</label>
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

export default function UsuariosPage() {
  const qc = useQueryClient()
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const { data: usuarios, isLoading } = useQuery({
    queryKey: ['usuarios-all'],
    queryFn: () => usuariosApi.listar(),
    select: r => r.data.data,
  })

  const deleteMut = useMutation({
    mutationFn: id => usuariosApi.eliminar(id),
    onSuccess: () => {
      toast.success('Usuario desactivado')
      qc.invalidateQueries({ queryKey: ['usuarios-all'] })
      setDeleteTarget(null)
    },
    onError: e => toast.error(e.response?.data?.error ?? 'Error'),
  })

  const fmt = d => new Date(d).toLocaleDateString('es-MX')

  return (
    <div>
      <PageHeader
        title="Usuarios"
        subtitle="Gestión de accesos al sistema"
        action={
          <button className="btn-primary" onClick={() => { setEditTarget(null); setModalOpen(true) }}>
            <Plus size={16} /> Nuevo usuario
          </button>
        }
      />

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-16"><Spinner size={28} /></div>
        ) : !usuarios?.length ? (
          <EmptyState message="Sin usuarios registrados" icon={Users} />
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">Nombre</th>
                <th className="table-th">Email</th>
                <th className="table-th">Rol</th>
                <th className="table-th">Estado</th>
                <th className="table-th">Creado</th>
                <th className="table-th w-24">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {usuarios.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="table-td font-medium">{u.nombre}</td>
                  <td className="table-td text-gray-500">{u.email}</td>
                  <td className="table-td">
                    {u.rol === 'ADMIN'
                      ? <span className="badge-amber">Admin</span>
                      : <span className="badge-blue">Usuario</span>}
                  </td>
                  <td className="table-td">
                    {u.activo ? <span className="badge-green">Activo</span> : <span className="badge-gray">Inactivo</span>}
                  </td>
                  <td className="table-td text-gray-400 text-xs">{fmt(u.createdAt)}</td>
                  <td className="table-td">
                    <div className="flex gap-1">
                      <button className="btn-ghost p-1.5" onClick={() => { setEditTarget(u); setModalOpen(true) }}><Pencil size={15} /></button>
                      <button className="btn-ghost p-1.5 text-red-500 hover:bg-red-50" onClick={() => setDeleteTarget(u)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <UsuarioModal open={modalOpen} onClose={() => { setModalOpen(false); setEditTarget(null) }} usuario={editTarget} />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        loading={deleteMut.isPending}
        title="Desactivar usuario"
        message={`¿Desactivar al usuario "${deleteTarget?.nombre}"? Perderá acceso al sistema.`}
      />
    </div>
  )
}
