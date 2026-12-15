'use client'

import { useState, useEffect } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, AlertCircle } from 'lucide-react'

interface EditItemDialogProps {
  item: any | null
  categories: { id: string; name: string }[]
  locations: { id: string; name: string }[]
  onClose: () => void
}

export function EditItemDialog({
  item,
  categories,
  locations,
  onClose,
}: EditItemDialogProps) {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [status, setStatus] = useState('operativo')
  const [minStock, setMinStock] = useState(0)
  const [description, setDescription] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  useEffect(() => {
    if (item) {
      setCode(item.code ?? '')
      setName(item.name ?? '')
      setBrand(item.brand ?? '')
      setModel(item.model ?? '')
      setCategoryId(item.category_id ?? '')
      setLocationId(item.location_id ?? '')
      setStatus(item.status ?? 'operativo')
      setMinStock(item.min_stock ?? 0)
      setDescription(item.description ?? '')
      setPhotoFile(null)
      setError(null)
    }
  }, [item])

  if (!item) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      let photoUrl = item.photo_url

      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop()
        const filePath = `${item.module_id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`

        const { error: uploadError } = await supabase.storage
          .from('inventory-photos')
          .upload(filePath, photoFile)

        if (uploadError) {
          throw new Error('Error al subir la nueva fotografía: ' + uploadError.message)
        }

        const { data: publicUrlData } = supabase.storage
          .from('inventory-photos')
          .getPublicUrl(filePath)

        photoUrl = publicUrlData.publicUrl
      }

      const { error: updateError } = await supabase
        .from('items')
        .update({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          brand: brand.trim() || null,
          model: model.trim() || null,
          category_id: categoryId || null,
          location_id: locationId || null,
          status,
          min_stock: Number(minStock),
          description: description.trim() || null,
          photo_url: photoUrl,
        })
        .eq('id', item.id)

      if (updateError) throw new Error(updateError.message)

      onClose()
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'No se pudieron guardar los cambios.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-[#202630]">Editar Artículo</DialogTitle>
          <DialogDescription className="text-[#697586]">
            Modifica los datos de la ficha. Para cambiar la cantidad utiliza los botones + y −.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-code">Código / QR *</Label>
              <Input
                id="edit-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="h-10 uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Estado operativo *</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="operativo">Operativo</SelectItem>
                  <SelectItem value="en_reparacion">En reparación</SelectItem>
                  <SelectItem value="en_mantencion">En mantención</SelectItem>
                  <SelectItem value="fuera_de_servicio">Fuera de servicio</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Nombre del artículo *</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-10"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-brand">Marca</Label>
              <Input
                id="edit-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-model">Modelo</Label>
              <Input
                id="edit-model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="h-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Categoría</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Ubicación</Label>
              <Select value={locationId} onValueChange={setLocationId}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-minStock">Stock mínimo alerta</Label>
              <Input
                id="edit-minStock"
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-photo">Cambiar fotografía (opcional)</Label>
              <Input
                id="edit-photo"
                type="file"
                accept="image/*"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                className="h-10 cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-desc">Descripción / Notas</Label>
            <Textarea
              id="edit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
              className="bg-[#E87524] hover:bg-[#d16317] text-white"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar Cambios
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
