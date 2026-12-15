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
  HandCoins,
  PlusCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Loader2,
  AlertCircle,
  User,
  Calendar,
  RotateCcw,
} from 'lucide-react'

interface LoansClientProps {
  loans: any[]
  availableItems: { id: string; module_id: string; code: string; name: string; quantity: number }[]
}

export function LoansClient({ loans, availableItems }: LoansClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'active' | 'returned'>('all')
  const [loading, setLoading] = useState(false)
  const [returningId, setReturningId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [itemId, setItemId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [borrowerName, setBorrowerName] = useState('')
  const [borrowerRole, setBorrowerRole] = useState('Docente')
  const [expectedReturnDate, setExpectedReturnDate] = useState('')
  const [notes, setNotes] = useState('')

  const selectedItem = availableItems.find((i) => i.id === itemId)

  const filteredLoans = loans.filter((loan) => {
    if (filter === 'active') return loan.status === 'activo' || loan.status === 'atrasado'
    if (filter === 'returned') return loan.status === 'devuelto'
    return true
  })

  const handleCreateLoan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedItem) return

    setLoading(true)
    setError(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      // 1. Descontar stock mediante la función atómica con trazabilidad
      const { error: movError } = await supabase.rpc('register_stock_movement', {
        p_item_id: selectedItem.id,
        p_movement_type: 'salida',
        p_quantity: Number(quantity),
        p_reason: `Préstamo a ${borrowerName.trim()} (${borrowerRole})`,
        p_notes: notes.trim() || null,
      })

      if (movError) throw new Error(movError.message)

      // 2. Registrar el préstamo
      const { error: loanError } = await supabase.from('loans').insert({
        module_id: selectedItem.module_id,
        item_id: selectedItem.id,
        quantity: Number(quantity),
        borrower_name: borrowerName.trim(),
        borrower_role: borrowerRole,
        expected_return_date: new Date(`${expectedReturnDate}T18:00:00`).toISOString(),
        notes: notes.trim() || null,
        authorized_by: user?.id,
      })

      if (loanError) throw new Error(loanError.message)

      setItemId('')
      setQuantity(1)
      setBorrowerName('')
      setExpectedReturnDate('')
      setNotes('')
      setOpen(false)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'No se pudo registrar el préstamo.')
    } finally {
      setLoading(false)
    }
  }

  const handleReturnLoan = async (loan: any) => {
    setReturningId(loan.id)
    try {
      // 1. Reintegrar unidades al inventario con trazabilidad
      const { error: movError } = await supabase.rpc('register_stock_movement', {
        p_item_id: loan.items.id,
        p_movement_type: 'entrada',
        p_quantity: Number(loan.quantity),
        p_reason: `Devolución de préstamo (${loan.borrower_name})`,
        p_notes: null,
      })

      if (movError) throw new Error(movError.message)

      // 2. Marcar préstamo como devuelto
      await supabase
        .from('loans')
        .update({
          status: 'devuelto',
          actual_return_date: new Date().toISOString(),
        })
        .eq('id', loan.id)

      router.refresh()
    } finally {
      setReturningId(null)
    }
  }
  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
            Préstamos y Devoluciones
          </h1>
          <p className="text-sm text-[#697586]">
            Control de equipos entregados a docentes, estudiantes o actividades
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#E87524] hover:bg-[#d16317] text-white h-11 font-medium">
              <PlusCircle className="w-4 h-4 mr-2" />
              Nuevo Préstamo
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#202630]">Registrar Préstamo</DialogTitle>
              <DialogDescription className="text-[#697586]">
                Descuenta temporalmente del inventario y registra al responsable.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreateLoan} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Equipo operativo disponible *</Label>
                <Select
                  value={itemId}
                  onValueChange={(val) => {
                    setItemId(val)
                    setQuantity(1)
                  }}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecciona un equipo..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.code} · {item.name} (Disp: {item.quantity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="loanQty">Cantidad *</Label>
                  <Input
                    id="loanQty"
                    type="number"
                    min={1}
                    max={selectedItem?.quantity ?? 1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="returnDate">Fecha devolución *</Label>
                  <Input
                    id="returnDate"
                    type="date"
                    value={expectedReturnDate}
                    onChange={(e) => setExpectedReturnDate(e.target.value)}
                    required
                    className="h-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="borrower">Solicitante *</Label>
                  <Input
                    id="borrower"
                    placeholder="Nombre completo"
                    value={borrowerName}
                    onChange={(e) => setBorrowerName(e.target.value)}
                    required
                    className="h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Rol</Label>
                  <Select value={borrowerRole} onValueChange={setBorrowerRole}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Docente">Docente</SelectItem>
                      <SelectItem value="Estudiante">Estudiante</SelectItem>
                      <SelectItem value="Asistente">Asistente</SelectItem>
                      <SelectItem value="Área / Taller">Área / Taller</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="loanNotes">Actividad o destino (opcional)</Label>
                <Textarea
                  id="loanNotes"
                  placeholder="Ej. Acto cívico patio techado, ensayo banda..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading || !itemId}
                  className="bg-[#E87524] hover:bg-[#d16317] text-white"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Registrar Préstamo
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        <Button
          variant={filter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('all')}
          className={filter === 'all' ? 'bg-[#202630]' : ''}
        >
          Todos ({loans.length})
        </Button>
        <Button
          variant={filter === 'active' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('active')}
          className={filter === 'active' ? 'bg-[#E87524]' : ''}
        >
          Activos ({loans.filter((l) => l.status !== 'devuelto').length})
        </Button>
        <Button
          variant={filter === 'returned' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('returned')}
          className={filter === 'returned' ? 'bg-emerald-600' : ''}
        >
          Devueltos ({loans.filter((l) => l.status === 'devuelto').length})
        </Button>
      </div>
      {/* Tarjetas de Préstamos */}
      {filteredLoans.length === 0 ? (
        <Card className="bg-white border-slate-200">
          <CardContent className="py-12 text-center">
            <HandCoins className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-medium text-[#202630]">No hay préstamos registrados</p>
            <p className="text-sm text-[#697586] mt-1">
              Usa &ldquo;Nuevo Préstamo&rdquo; cuando entregues un equipo a un docente o actividad.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLoans.map((loan) => {
            const isReturned = loan.status === 'devuelto'
            const isOverdue =
              !isReturned && new Date(loan.expected_return_date) < new Date()

            const expectedDateStr = new Date(
              loan.expected_return_date
            ).toLocaleDateString('es-CL', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })

            return (
              <Card key={loan.id} className="bg-white border-slate-200 flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono font-semibold text-[#E87524]">
                        {loan.items?.code} · Cant: {loan.quantity}
                      </span>
                      <h3 className="font-semibold text-[#202630]">{loan.items?.name}</h3>
                    </div>

                    {isReturned ? (
                      <Badge
                        variant="outline"
                        className="bg-emerald-100 text-emerald-800 border-emerald-200 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Devuelto
                      </Badge>
                    ) : isOverdue ? (
                      <Badge
                        variant="outline"
                        className="bg-red-100 text-red-800 border-red-200 flex items-center gap-1"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Atrasado
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="bg-blue-100 text-blue-800 border-blue-200 flex items-center gap-1"
                      >
                        <Clock className="w-3.5 h-3.5" /> En préstamo
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-[#697586] bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        <strong className="text-[#202630]">{loan.borrower_name}</strong> (
                        {loan.borrower_role})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Devolución: {expectedDateStr}</span>
                    </div>
                  </div>

                  {loan.notes && (
                    <p className="text-xs text-[#697586] italic">Nota: {loan.notes}</p>
                  )}
                </CardContent>

                {!isReturned && (
                  <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                    <Button
                      size="sm"
                      onClick={() => handleReturnLoan(loan)}
                      disabled={returningId === loan.id}
                      className="bg-[#202630] hover:bg-slate-800 text-white"
                    >
                      {returningId === loan.id ? (
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-4 h-4 mr-1.5" />
                      )}
                      Registrar Devolución
                    </Button>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
