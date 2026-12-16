'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { NewItemDialog } from './new-item-dialog'
import { EditItemDialog } from './edit-item-dialog'
import { StockMovementDialog } from './stock-movement-dialog'
import { QrScannerDialog } from './qr-scanner-dialog'
import {
  Search,
  Plus,
  Minus,
  CheckCircle2,
  Wrench,
  AlertTriangle,
  XCircle,
  Archive,
  Package,
  MapPin,
  QrCode,
  Pencil,
} from 'lucide-react'

const statusConfig: Record<
  string,
  { label: string; color: string; icon: React.ElementType }
> = {
  operativo: {
    label: 'Operativo',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
  en_reparacion: {
    label: 'En reparación',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: Wrench,
  },
  en_mantencion: {
    label: 'En mantención',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: AlertTriangle,
  },
  fuera_de_servicio: {
    label: 'Fuera de servicio',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: XCircle,
  },
  dado_de_baja: {
    label: 'Dado de baja',
    color: 'bg-slate-200 text-slate-700 border-slate-300',
    icon: Archive,
  },
}

interface InventoryClientProps {
  module: { id: string; name: string }
  items: any[]
  categories: { id: string; name: string }[]
  locations: { id: string; name: string }[]
}

export function InventoryClient({
  module,
  items,
  categories,
  locations,
}: InventoryClientProps) {
  const [search, setSearch] = useState('')
  useEffect(() => {
  const params = new URLSearchParams(window.location.search)
  const q = params.get('q')
  if (q) setSearch(q)
}, [])
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  const [movementModal, setMovementModal] = useState<{
    item: any
    type: 'entrada' | 'salida'
  } | null>(null)
  const [editingItem, setEditingItem] = useState<any | null>(null)

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.code.toLowerCase().includes(search.toLowerCase()) ||
      (item.brand ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (item.model ?? '').toLowerCase().includes(search.toLowerCase())

    const matchesCategory =
      selectedCategory === 'all' || item.category_id === selectedCategory

    const matchesStatus =
      selectedStatus === 'all' || item.status === selectedStatus

    return matchesSearch && matchesCategory && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
            Inventario · {module.name}
          </h1>
          <p className="text-sm text-[#697586]">
            {items.length} artículos registrados en esta dependencia
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
  <QrScannerDialog onScanSuccess={(code) => setSearch(code)} />
  <Button asChild variant="outline" className="h-11 border-slate-300">
    <Link href="/etiquetas-qr">
      <QrCode className="w-4 h-4 mr-2 text-[#202630]" />
      Etiquetas QR
    </Link>
  </Button>
  <NewItemDialog
    moduleId={module.id}
    categories={categories}
    locations={locations}
  />
</div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="h-11 border-slate-300">
            <Link href="/etiquetas-qr">
              <QrCode className="w-4 h-4 mr-2 text-[#202630]" />
              Etiquetas QR
            </Link>
          </Button>
          <NewItemDialog
            moduleId={module.id}
            categories={categories}
            locations={locations}
          />
        </div>
      </div>

      {/* Buscador y Filtros */}
      <Card className="bg-white border-slate-200">
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-3.5 text-[#697586]" />
            <Input
              placeholder="Buscar por nombre, código, marca o modelo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11 bg-white"
            />
          </div>

          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="h-11 bg-white">
              <SelectValue placeholder="Categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las categorías</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="h-11 bg-white">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              {Object.entries(statusConfig).map(([key, cfg]) => (
                <SelectItem key={key} value={key}>
                  {cfg.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
      {/* Lista de Artículos */}
      {filteredItems.length === 0 ? (
        <Card className="bg-white border-slate-200">
          <CardContent className="py-12 text-center">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-medium text-[#202630]">No se encontraron artículos</p>
            <p className="text-sm text-[#697586] mt-1">
              Ajusta los filtros o haz clic en &ldquo;Nuevo Artículo&rdquo; para agregar el primero.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const st = statusConfig[item.status] ?? statusConfig.operativo
            const StatusIcon = st.icon
            const isLowStock =
              item.quantity <= item.min_stock && item.status !== 'dado_de_baja'

            return (
              <Card
                key={item.id}
                className="bg-white border-slate-200 overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Imagen o Placeholder */}
                  <div className="h-40 bg-slate-100 relative flex items-center justify-center border-b border-slate-100">
                    {item.photo_url ? (
                      <img
                        src={item.photo_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-12 h-12 text-slate-300" />
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold bg-[#202630] text-white">
                      {item.code}
                    </span>
                    <Badge
                      variant="outline"
                      className={`absolute top-2.5 right-2.5 flex items-center gap-1 ${st.color}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {st.label}
                    </Badge>
                  </div>

                  <CardContent className="p-4">
                    <div className="text-xs font-medium text-[#E87524] mb-1">
                      {item.categories?.name ?? 'Sin categoría'}
                    </div>
                    <h3 className="font-semibold text-base text-[#202630] line-clamp-1">
                      {item.name}
                    </h3>
                    {(item.brand || item.model) && (
                      <p className="text-xs text-[#697586] mt-0.5">
                        {[item.brand, item.model].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {item.locations?.name && (
                      <div className="flex items-center gap-1 text-xs text-[#697586] mt-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.locations.name}</span>
                      </div>
                    )}
                  </CardContent>
                </div>

                {/* Pie táctil con Stock y botones Editar, + / - */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[#697586] block">Stock disponible</span>
                    <span
                      className={`text-xl font-bold ${
                        isLowStock ? 'text-red-600' : 'text-[#202630]'
                      }`}
                    >
                      {item.quantity}{' '}
                      <span className="text-xs font-normal text-[#697586]">
                        {item.control_type === 'individual' ? 'unid.' : 'cant.'}
                      </span>
                    </span>
                  </div>

                  {item.status !== 'dado_de_baja' && (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setEditingItem(item)}
                        className="h-10 w-10 border-slate-300 hover:bg-slate-100 text-[#202630]"
                        title="Editar ficha del artículo"
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={item.quantity <= 0}
                        onClick={() => setMovementModal({ item, type: 'salida' })}
                        className="h-10 w-10 border-slate-300 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300"
                        title="Registrar salida (-)"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setMovementModal({ item, type: 'entrada' })}
                        className="h-10 w-10 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300"
                        title="Registrar entrada (+)"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal de Entrada/Salida rápida */}
      <StockMovementDialog
        item={movementModal?.item ?? null}
        type={movementModal?.type ?? 'entrada'}
        onClose={() => setMovementModal(null)}
      />

      {/* Modal de Edición de Artículo */}
      <EditItemDialog
        item={editingItem}
        categories={categories}
        locations={locations}
        onClose={() => setEditingItem(null)}
      />
    </div>
  )
}
