import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Save } from 'lucide-react'
import { productosApi, categoriasApi, marcasApi } from '../../api'
import { PageHeader, FormField, Spinner } from '../../components/ui'
import toast from 'react-hot-toast'

export default function ProductoForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { activo: true, stockActual: 0, stockMinimo: 0 }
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

  const { data: producto, isLoading: loadingProducto } = useQuery({
    queryKey: ['producto', id],
    queryFn: () => productosApi.buscarPorId(id),
    select: r => r.data.data,
    enabled: isEdit,
  })

  useEffect(() => {
    if (producto) {
      reset({
        sku: producto.sku,
        codigoBarras: producto.codigoBarras ?? '',
        nombre: producto.nombre,
        descripcion: producto.descripcion ?? '',
        idCategoria: producto.idCategoria,
        idMarca: producto.idMarca ?? '',
        unidadMedida: producto.unidadMedida ?? '',
        pesoKg: producto.pesoKg ?? '',
        stockActual: producto.stockActual,
        stockMinimo: producto.stockMinimo,
        stockMaximo: producto.stockMaximo ?? '',
        precioCompra: producto.precioCompra ?? '',
        precioVenta: producto.precioVenta,
        precioMayoreo: producto.precioMayoreo ?? '',
        fotoUrl: producto.fotoUrl ?? '',
        activo: producto.activo,
      })
    }
  }, [producto, reset])

  const mutation = useMutation({
    mutationFn: (data) => {
      const payload = {
        ...data,
        idCategoria: Number(data.idCategoria),
        idMarca: data.idMarca ? Number(data.idMarca) : null,
        stockActual: Number(data.stockActual),
        stockMinimo: Number(data.stockMinimo),
        stockMaximo: data.stockMaximo ? Number(data.stockMaximo) : null,
        precioCompra: data.precioCompra ? Number(data.precioCompra) : null,
        precioVenta: Number(data.precioVenta),
        precioMayoreo: data.precioMayoreo ? Number(data.precioMayoreo) : null,
        pesoKg: data.pesoKg ? Number(data.pesoKg) : null,
        codigoBarras: data.codigoBarras || null,
        fotoUrl: data.fotoUrl || null,
      }
      return isEdit ? productosApi.actualizar(id, payload) : productosApi.crear(payload)
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Producto actualizado' : 'Producto creado')
      qc.invalidateQueries({ queryKey: ['productos'] })
      navigate('/productos')
    },
    onError: (e) => {
      const err = e.response?.data
      if (err?.data) {
        Object.entries(err.data).forEach(([field, msg]) => toast.error(`${field}: ${msg}`))
      } else {
        toast.error(err?.error ?? 'Error al guardar')
      }
    },
  })

  if (isEdit && loadingProducto) {
    return <div className="flex justify-center py-20"><Spinner size={32} /></div>
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={isEdit ? 'Editar producto' : 'Nuevo producto'}
        subtitle={isEdit ? `Editando: ${producto?.nombre ?? ''}` : 'Agrega un producto al catálogo'}
        action={
          <button className="btn-secondary" onClick={() => navigate('/productos')}>
            <ArrowLeft size={16} /> Volver
          </button>
        }
      />

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-6">
        {/* Identificación */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Identificación</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="SKU" required error={errors.sku?.message}>
              <input className={`input ${errors.sku ? 'input-error':''}`}
                placeholder="PROD-001"
                {...register('sku', { required: 'Obligatorio' })} />
            </FormField>
            <FormField label="Código de barras" error={errors.codigoBarras?.message}>
              <input className="input" placeholder="7501000000000"
                {...register('codigoBarras')} />
            </FormField>
            <FormField label="Nombre" required error={errors.nombre?.message} >
              <input className={`input ${errors.nombre ? 'input-error':''}`}
                placeholder="Nombre del producto"
                {...register('nombre', { required: 'Obligatorio' })} />
            </FormField>
            <FormField label="Unidad de medida" error={errors.unidadMedida?.message}>
              <select className="input" {...register('unidadMedida')}>
                <option value="">Seleccionar</option>
                <option value="pieza">Pieza</option>
                <option value="metro">Metro</option>
                <option value="rollo">Rollo</option>
                <option value="caja">Caja</option>
                <option value="kg">Kilogramo</option>
                <option value="litro">Litro</option>
                <option value="juego">Juego</option>
                <option value="par">Par</option>
              </select>
            </FormField>
            <FormField label="Categoría" required error={errors.idCategoria?.message}>
              <select className={`input ${errors.idCategoria ? 'input-error':''}`}
                {...register('idCategoria', { required: 'Obligatorio' })}>
                <option value="">Seleccionar categoría</option>
                {cats?.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </FormField>
            <FormField label="Marca">
              <select className="input" {...register('idMarca')}>
                <option value="">Sin marca</option>
                {marcas?.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
              </select>
            </FormField>
            <div className="sm:col-span-2">
              <FormField label="Descripción">
                <textarea className="input resize-none" rows={2}
                  placeholder="Descripción del producto"
                  {...register('descripcion')} />
              </FormField>
            </div>
          </div>
        </div>

        {/* Stock */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Stock</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <FormField label="Stock actual" required error={errors.stockActual?.message}>
              <input type="number" min="0" className="input"
                {...register('stockActual', { required: 'Obligatorio', min: 0 })} />
            </FormField>
            <FormField label="Stock mínimo">
              <input type="number" min="0" className="input" {...register('stockMinimo')} />
            </FormField>
            <FormField label="Stock máximo">
              <input type="number" min="0" className="input" {...register('stockMaximo')} />
            </FormField>
          </div>
        </div>

        {/* Precios */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Precios</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Precio de compra">
              <input type="number" step="0.01" min="0" className="input"
                placeholder="0.00" {...register('precioCompra')} />
            </FormField>
            <FormField label="Precio de venta" required error={errors.precioVenta?.message}>
              <input type="number" step="0.01" min="0.01" className={`input ${errors.precioVenta?'input-error':''}`}
                placeholder="0.00"
                {...register('precioVenta', { required: 'Obligatorio' })} />
            </FormField>
            <FormField label="Precio mayoreo">
              <input type="number" step="0.01" min="0" className="input"
                placeholder="0.00" {...register('precioMayoreo')} />
            </FormField>
          </div>
        </div>

        {/* Extra */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Información adicional</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Peso (kg)">
              <input type="number" step="0.001" min="0" className="input"
                placeholder="0.000" {...register('pesoKg')} />
            </FormField>
            <FormField label="URL de foto">
              <input className="input" placeholder="https://..." {...register('fotoUrl')} />
            </FormField>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="activo" className="w-4 h-4 rounded text-brand-600"
                {...register('activo')} />
              <label htmlFor="activo" className="text-sm text-gray-700">Producto activo</label>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" className="btn-secondary" onClick={() => navigate('/productos')}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? <Spinner size={16} /> : <Save size={16} />}
            {isEdit ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </div>
      </form>
    </div>
  )
}
