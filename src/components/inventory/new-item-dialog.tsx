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
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PlusCircle, Loader2, AlertCircle } from 'lucide-react'

interface NewItemDialogProps {
  moduleId: string
  categories: { id: string; name: string }[]
  locations: { id: string; name: string }[]
}

export function NewItemDialog({ moduleId, categories, locations }: NewItemDialogProps) {
  const router = useRouter()
  const supabase = createClient()

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [locationId, setLocationId] = useState('')
  const [controlType, setControlType] = useState<'quantity' | 'individual'>('quantity')
  const [initialStock, setInitialStock] = useState(1)
  const [minStock, setMinStock] = useState(0)
  const [description, setDescription] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      let photoUrl: string | null = null

      if (photoFile) {
        const fileExt = photoFile.name.split('.').pop()
        const filePath = `${moduleId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`

        const { error: uploadError } = await supabase.storage
          .from('inventory-photos')
          .upload(filePath, photoFile)

        if (uploadError) throw new Error('Error al subir la fotografía: ' + uploadError.message)

        const { data: publicUrlData } = supabase.storage
          .from('inventory-photos')
          .getPublicUrl(filePath)

        photoUrl = publicUrlData.publicUrl
      }

      const { data: newItem, error: insertError } = await supabase
        .from('items')
        .insert({
          module_id: moduleId,
          code: code.trim().toUpperCase(),
          name: name.trim(),
          brand: brand.trim() || null,
          model: model.trim() || null,
          category_id: categoryId || null,
          location_id: locationId || null,
          control_type: controlType,
          quantity: 0,
          min_stock: Number(minStock),
          description: description.trim() || null,
          photo_url: photoUrl,
          created_by: user?.id,
        })
        .select('id')
        .single()

      if (insertError) throw new Error(insertError.message)

      if (Number(initialStock) > 0 && newItem) {
        const { error: movError } = await supabase.rpc('register_stock_movement', {
          p_item_id: newItem.id,
          p_movement_type: 'entrada',
          p_quantity: Number(initialStock),
          p_reason: 'Inventario inicial al registrar artículo',
          p_notes: null,
        })
        if (movError) throw new Error(movError.message)
      }

      setCode('')
      setName('')
      setBrand('')
      setModel('')
      setDescription('')
      setPhotoFile(null)
      setInitialStock(1)
      setOpen(false)
      router.refresh()
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error al guardar el artículo.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#E87524] hover:bg-[#d16317] text-white h-11 font-medium">
          <PlusCircle className="w-4 h-4 mr-2" />
          Nuevo Artículo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto bg-white">
        <DialogHeader>
          <DialogTitle className="text-[#202630]">Registrar Nuevo Artículo</DialogTitle>
          <DialogDescription className="text-[#697586]">
            Ingresa los datos del equipo o insumo para Música y Amplificación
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
              <Label htmlFor="code">Código / QR *</Label>
              <Input
                id="code"
                placeholder="Ej. MUS-001"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="h-10 uppercase"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="control">Tipo de control *</Label>
              <Select
                value={controlType}
                onValueChange={(v: 'quantity' | 'individual') => setControlType(v)}
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quantity">Por cantidad (cables, atriles)</SelectItem>
                  <SelectItem value="individual">Individual (guitarras, consolas)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre del artículo *</Label>
            <Input
              id="name"
              placeholder="Ej. Micrófono dinámico Shure SM58"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="h-10"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="brand">Marca</Label>
              <Input
                id="brand"
                placeholder="Ej. Shure, Yamaha"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="model">Modelo</Label>
              <Input
                id="model"
                placeholder="Ej. SM58-LC"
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

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="initialStock">Stock inicial *</Label>
              <Input
                id="initialStock"
                type="number"
                min={0}
                value={initialStock}
                onChange={(e) => setInitialStock(Number(e.target.value))}
                required
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="minStock">Stock mínimo alerta</Label>
              <Input
                id="minStock"
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                className="h-10"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="photo">Fotografía del equipo (opcional)</Label>
            <Input
              id="photo"
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              className="h-10 cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="desc">Descripción / Notas</Label>
            <Textarea
              id="desc"
              placeholder="Características, accesorios incluidos, estado físico..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-[#E87524] hover:bg-[#d16317] text-white"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar Artículo
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
