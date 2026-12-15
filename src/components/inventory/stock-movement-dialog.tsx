'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Loader2, Plus, Minus, AlertCircle } from 'lucide-react'

interface StockMovementDialogProps {
  item: {
    id: string
    name: string
    code: string
    quantity: number
  } | null
  type: 'entrada' | 'salida'
  onClose: () => void
}

export function StockMovementDialog({ item, type, onClose }: StockMovementDialogProps) {
  const router = useRouter()
  const supabase = createClient()

  const [quantity, setQuantity] = useState(1)
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!item) return null

  const isEntry = type === 'entrada'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error: rpcError } = await supabase.rpc('register_stock_movement', {
      p_item_id: item.id,
      p_movement_type: type,
      p_quantity: Number(quantity),
      p_reason: reason.trim(),
      p_notes: notes.trim() || null,
    })

    setLoading(false)

    if (rpcError) {
      setError(rpcError.message || 'No se pudo registrar el movimiento.')
      return
    }

    setQuantity(1)
    setReason('')
    setNotes('')
    onClose()
    router.refresh()
  }

  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#202630]">
            {isEntry ? (
              <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                <Plus className="w-4 h-4" />
              </span>
            ) : (
              <span className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
                <Minus className="w-4 h-4" />
              </span>
            )}
            {isEntry ? 'Registrar Entrada (+)' : 'Registrar Salida (−)'}
          </DialogTitle>
          <DialogDescription className="text-[#697586]">
            <strong>{item.name}</strong> ({item.code}) · Stock actual:{' '}
            <strong className="text-[#202630]">{item.quantity}</strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="mov-qty">Cantidad</Label>
            <Input
              id="mov-qty"
              type="number"
              min={1}
              max={!isEntry ? item.quantity : undefined}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              required
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mov-reason">Motivo obligatorio</Label>
            <Input
              id="mov-reason"
              placeholder={
                isEntry
                  ? 'Ej. Compra nueva, reposición, devolución'
                  : 'Ej. Uso en acto escolar, cable dañado, traslado'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="mov-notes">Observación (opcional)</Label>
            <Textarea
              id="mov-notes"
              placeholder="Detalles adicionales..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className={
                isEntry
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-[#E87524] hover:bg-[#d16317] text-white'
              }
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirmar {isEntry ? 'Entrada' : 'Salida'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
