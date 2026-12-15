'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Search,
  ArrowUpCircle,
  ArrowDownCircle,
  SlidersHorizontal,
  ArchiveX,
  Loader2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react'

const typeConfig: Record<
  string,
  { label: string; color: string; icon: React.ElementType }
> = {
  entrada: {
    label: 'Entrada',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: ArrowUpCircle,
  },
  salida: {
    label: 'Salida',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: ArrowDownCircle,
  },
  ajuste: {
    label: 'Ajuste',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: SlidersHorizontal,
  },
  baja: {
    label: 'Baja',
    color: 'bg-red-100 text-red-800 border-red-200',
    icon: ArchiveX,
  },
}

interface MovementsClientProps {
  movements: any[]
  activeItems: { id: string; code: string; name: string; quantity: number }[]
}

export function MovementsClient({ movements, activeItems }: MovementsClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')

  // Estado para el modal de Baja
  const [openBaja, setOpenBaja] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState('')
  const [bajaQty, setBajaQty] = useState(1)
  const [bajaReason, setBajaReason] = useState('')
  const [bajaNotes, setBajaNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedItem = activeItems.find((i) => i.id === selectedItemId)

  const filteredMovements = movements.filter((mov) => {
    const itemName = mov.items?.name ?? ''
    const itemCode = mov.items?.code ?? ''
    const userName = mov.profiles?.full_name ?? ''

    const matchesSearch =
      itemName.toLowerCase().includes(search.toLowerCase()) ||
      itemCode.toLowerCase().includes(search.toLowerCase()) ||
      mov.reason.toLowerCase().includes(search.toLowerCase()) ||
      userName.toLowerCase().includes(search.toLowerCase())

    const matchesType = typeFilter === 'all' || mov.movement_type === typeFilter

    return matchesSearch && matchesType
  })

  const handleRegisterBaja = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedItemId) return

    setLoading(true)
    setError(null)

    const { error: rpcError } = await supabase.rpc('register_stock_movement', {
      p_item_id: selectedItemId,
      p_movement_type: 'baja',
      p_quantity: Number(bajaQty),
      p_reason: bajaReason.trim(),
      p_notes: bajaNotes.trim() || null,
    })

    setLoading(false)

    if (rpcError) {
      setError(rpcError.message || 'No se pudo registrar la baja.')
      return
    }

    setSelectedItemId('')
    setBajaQty(1)
    setBajaReason('')
    setBajaNotes('')
    setOpenBaja(false)
    router.refresh()
  }
  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
            Historial de Movimientos
          </h1>
          <p className="text-sm text-[#697586]">
            Trazabilidad completa de entradas, salidas, ajustes y bajas
          </p>
        </div>

        {/* Modal Registrar Baja */}
        <Dialog open={openBaja} onOpenChange={setOpenBaja}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="h-11 font-medium">
              <ArchiveX className="w-4 h-4 mr-2" />
              Registrar Baja
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#202630]">Registrar Baja de Equipo</DialogTitle>
              <DialogDescription className="text-[#697586]">
                Descuenta unidades definitivamente conservando el historial en el sistema.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleRegisterBaja} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Artículo a dar de baja *</Label>
                <Select
                  value={selectedItemId}
                  onValueChange={(val) => {
                    setSelectedItemId(val)
                    setBajaQty(1)
                  }}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecciona un artículo..." />
                  </SelectTrigger>
                  <SelectContent>
                    {activeItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.code} · {item.name} (Stock: {item.quantity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bajaQty">Cantidad a dar de baja *</Label>
                <Input
                  id="bajaQty"
                  type="number"
                  min={1}
                  max={selectedItem?.quantity ?? 1}
                  value={bajaQty}
                  onChange={(e) => setBajaQty(Number(e.target.value))}
                  required
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bajaReason">Motivo de la baja *</Label>
                <Input
                  id="bajaReason"
                  placeholder="Ej. Daño irreparable, obsolescencia, extravío"
                  value={bajaReason}
                  onChange={(e) => setBajaReason(e.target.value)}
                  required
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bajaNotes">Observación / Acta (opcional)</Label>
                <Textarea
                  id="bajaNotes"
                  placeholder="N° de informe técnico o detalle adicional..."
                  value={bajaNotes}
                  onChange={(e) => setBajaNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpenBaja(false)}
                  disabled={loading}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={loading || !selectedItemId}
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Confirmar Baja
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Buscador y Filtro */}
      <Card className="bg-white border-slate-200">
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-3.5 text-[#697586]" />
            <Input
              placeholder="Buscar por artículo, código, motivo o responsable..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-11 bg-white"
            />
          </div>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-11 bg-white">
              <SelectValue placeholder="Tipo de movimiento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los movimientos</SelectItem>
              <SelectItem value="entrada">Entradas (+)</SelectItem>
              <SelectItem value="salida">Salidas (−)</SelectItem>
              <SelectItem value="baja">Bajas</SelectItem>
              <SelectItem value="ajuste">Ajustes</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Tabla de Movimientos */}
      <Card className="bg-white border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Artículo</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Cantidad</TableHead>
                <TableHead>Stock (Antes → Después)</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Responsable</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMovements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-[#697586]">
                    No hay movimientos registrados con estos filtros.
                  </TableCell>
                </TableRow>
              ) : (
                filteredMovements.map((mov) => {
                  const cfg = typeConfig[mov.movement_type] ?? typeConfig.entrada
                  const Icon = cfg.icon
                  const dateStr = new Date(mov.created_at).toLocaleDateString('es-CL', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })

                  return (
                    <TableRow key={mov.id}>
                      <TableCell className="text-xs text-[#697586] whitespace-nowrap">
                        {dateStr}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-[#202630]">
                          {mov.items?.name ?? 'Artículo'}
                        </div>
                        <div className="text-xs font-mono text-[#697586]">
                          {mov.items?.code}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`inline-flex items-center gap-1 ${cfg.color}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {cfg.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-[#202630]">
                        {mov.quantity}
                      </TableCell>
                      <TableCell className="text-xs text-[#697586] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          {mov.previous_stock}
                          <ArrowRight className="w-3 h-3" />
                          <strong className="text-[#202630]">{mov.new_stock}</strong>
                        </span>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        <p className="text-sm text-[#202630] truncate">{mov.reason}</p>
                        {mov.notes && (
                          <p className="text-xs text-[#697586] truncate">{mov.notes}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-[#697586] whitespace-nowrap">
                        {mov.profiles?.full_name ?? 'Sistema'}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  )
}
