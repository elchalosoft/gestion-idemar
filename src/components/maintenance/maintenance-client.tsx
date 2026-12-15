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
  Wrench,
  PlusCircle,
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
  Calendar,
  User,
} from 'lucide-react'

interface MaintenanceClientProps {
  maintenances: any[]
  items: { id: string; module_id: string; code: string; name: string; status: string }[]
}

export function MaintenanceClient({ maintenances, items }: MaintenanceClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [loading, setLoading] = useState(false)
  const [completingId, setCompletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [itemId, setItemId] = useState('')
  const [maintenanceType, setMaintenanceType] = useState<'preventiva' | 'correctiva'>('preventiva')
  const [responsible, setResponsible] = useState('')
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0])
  const [cost, setCost] = useState('0')
  const [description, setDescription] = useState('')

  const filteredList = maintenances.filter((m) => {
    if (filter === 'pending') return !m.is_completed
    if (filter === 'completed') return m.is_completed
    return true
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const selectedItem = items.find((i) => i.id === itemId)
    if (!selectedItem) return

    setLoading(true)
    setError(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const { error: insertError } = await supabase.from('maintenance').insert({
        module_id: selectedItem.module_id,
        item_id: selectedItem.id,
        maintenance_type: maintenanceType,
        description: description.trim(),
        responsible: responsible.trim(),
        cost: Number(cost) || 0,
        start_date: startDate,
        created_by: user?.id,
      })

      if (insertError) throw new Error(insertError.message)

      // Cambiar estado del artículo según tipo de mantención
      const newStatus = maintenanceType === 'correctiva' ? 'en_reparacion' : 'en_mantencion'
      await supabase.from('items').update({ status: newStatus }).eq('id', selectedItem.id)

      setItemId('')
      setResponsible('')
      setDescription('')
      setCost('0')
      setOpen(false)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'No se pudo registrar la mantención.')
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = async (maintenance: any) => {
    setCompletingId(maintenance.id)
    try {
      const today = new Date().toISOString().split('T')[0]

      await supabase
        .from('maintenance')
        .update({ is_completed: true, end_date: today })
        .eq('id', maintenance.id)

      if (maintenance.items?.id) {
        await supabase
          .from('items')
          .update({ status: 'operativo' })
          .eq('id', maintenance.items.id)
      }

      router.refresh()
    } finally {
      setCompletingId(null)
    }
  }
  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
            Mantenciones y Reparaciones
          </h1>
          <p className="text-sm text-[#697586]">
            Control técnico preventivo y correctivo con responsables y fechas
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#E87524] hover:bg-[#d16317] text-white h-11 font-medium">
              <PlusCircle className="w-4 h-4 mr-2" />
              Nueva Mantención
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#202630]">Registrar Mantención</DialogTitle>
              <DialogDescription className="text-[#697586]">
                El equipo cambiará automáticamente a estado en mantención o reparación.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreate} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Equipo / Artículo *</Label>
                <Select value={itemId} onValueChange={setItemId}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecciona un equipo..." />
                  </SelectTrigger>
                  <SelectContent>
                    {items.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.code} · {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Tipo *</Label>
                  <Select
                    value={maintenanceType}
                    onValueChange={(v: 'preventiva' | 'correctiva') => setMaintenanceType(v)}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="preventiva">Preventiva</SelectItem>
                      <SelectItem value="correctiva">Correctiva (Reparación)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="startDate">Fecha inicio *</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="h-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="responsible">Responsable / Técnico *</Label>
                  <Input
                    id="responsible"
                    placeholder="Ej. Taller externo / Docente"
                    value={responsible}
                    onChange={(e) => setResponsible(e.target.value)}
                    required
                    className="h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cost">Costo estimado ($)</Label>
                  <Input
                    id="cost"
                    type="number"
                    min={0}
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="h-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mDesc">Trabajo a realizar / Falla detectada *</Label>
                <Textarea
                  id="mDesc"
                  placeholder="Describe la revisión, calibración o falla..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={3}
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
                  Guardar Registro
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros rápidos */}
      <div className="flex gap-2">
        <Button
          variant={filter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('all')}
          className={filter === 'all' ? 'bg-[#202630]' : ''}
        >
          Todas ({maintenances.length})
        </Button>
        <Button
          variant={filter === 'pending' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('pending')}
          className={filter === 'pending' ? 'bg-[#E87524]' : ''}
        >
          En curso ({maintenances.filter((m) => !m.is_completed).length})
        </Button>
        <Button
          variant={filter === 'completed' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setFilter('completed')}
          className={filter === 'completed' ? 'bg-emerald-600' : ''}
        >
          Finalizadas ({maintenances.filter((m) => m.is_completed).length})
        </Button>
      </div>

      {/* Tarjetas de Mantención */}
      {filteredList.length === 0 ? (
        <Card className="bg-white border-slate-200">
          <CardContent className="py-12 text-center">
            <Wrench className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="font-medium text-[#202630]">No hay mantenciones en esta vista</p>
            <p className="text-sm text-[#697586] mt-1">
              Registra una revisión preventiva o reparación usando el botón superior.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredList.map((m) => (
            <Card key={m.id} className="bg-white border-slate-200 flex flex-col justify-between">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono font-semibold text-[#E87524]">
                      {m.items?.code}
                    </span>
                    <h3 className="font-semibold text-[#202630]">{m.items?.name}</h3>
                  </div>
                  <Badge
                    variant="outline"
                    className={
                      m.is_completed
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }
                  >
                    {m.is_completed ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Finalizada
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> En curso
                      </span>
                    )}
                  </Badge>
                </div>

                <p className="text-sm text-[#202630] bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {m.description}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs text-[#697586]">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{m.responsible}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Inicio: {m.start_date}</span>
                  </div>
                </div>
              </CardContent>

              {!m.is_completed && (
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                  <Button
                    size="sm"
                    onClick={() => handleComplete(m)}
                    disabled={completingId === m.id}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {completingId === m.id ? (
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    )}
                    Marcar como Finalizada (Operativo)
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
