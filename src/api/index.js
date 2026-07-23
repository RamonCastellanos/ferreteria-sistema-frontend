import api from './axiosInstance'

// ── Productos ──────────────────────────────────────────────
export const productosApi = {
  listar:       (params) => api.get('/productos', { params }),
  buscarPorId:  (id)     => api.get(`/productos/${id}`),
  buscarPorSku: (sku)    => api.get(`/productos/sku/${sku}`),
  bajoStock:    ()       => api.get('/productos/bajo-stock'),
  crear:        (data)   => api.post('/productos', data),
  actualizar:   (id, data) => api.put(`/productos/${id}`, data),
  eliminar:     (id)     => api.delete(`/productos/${id}`),
}

// ── Categorías ────────────────────────────────────────────
export const categoriasApi = {
  listar:      ()        => api.get('/categorias'),
  listarRaices:()        => api.get('/categorias/raices'),
  buscarPorId: (id)      => api.get(`/categorias/${id}`),
  crear:       (data)    => api.post('/categorias', data),
  actualizar:  (id, data)=> api.put(`/categorias/${id}`, data),
  eliminar:    (id)      => api.delete(`/categorias/${id}`),
}

// ── Marcas ────────────────────────────────────────────────
export const marcasApi = {
  listar:      ()        => api.get('/marcas'),
  buscarPorId: (id)      => api.get(`/marcas/${id}`),
  crear:       (data)    => api.post('/marcas', data),
  actualizar:  (id, data)=> api.put(`/marcas/${id}`, data),
  eliminar:    (id)      => api.delete(`/marcas/${id}`),
}

// ── Movimientos ───────────────────────────────────────────
export const movimientosApi = {
  listar:    (params) => api.get('/movimientos', { params }),
  registrar: (data)   => api.post('/movimientos', data),
}

// ── Usuarios ──────────────────────────────────────────────
export const usuariosApi = {
  listar:      ()        => api.get('/usuarios'),
  buscarPorId: (id)      => api.get(`/usuarios/${id}`),
  crear:       (data)    => api.post('/usuarios', data),
  actualizar:  (id, data)=> api.put(`/usuarios/${id}`, data),
  eliminar:    (id)      => api.delete(`/usuarios/${id}`),
}
