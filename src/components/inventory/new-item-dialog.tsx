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
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PlusCircle, Loader2, AlertCircle, Camera, ImagePlus } from 'lucide-react'

interface NewItemDialogProps {
  moduleId: string
  moduleSlug?: string
  categories: { id: string; name: string }[]
  locations: { id: string; name: string }[]
}

const getPrefixByCategory = (categoryName?: string): string => {
  if (!categoryName) return 'MUS'
  const normalized = categoryName.toLowerCase()

  // Categorías de Amplificación y Audio -> AMP-
  if (
    normalized.includes('amplif') ||
    normalized.includes('audio') ||
    normalized.includes('consola') ||
    normalized.includes('parlante') ||
    normalized.includes('monitor') ||
    normalized.includes('micrófono') ||
    normalized.includes('microfono') ||
    normalized.includes('cable')
  ) {
    return 'AMP'
  }

  // Instrumentos y resto de música -> MUS-
  return 'MUS'
}

export function NewItemDialog({
  moduleId,
  categories,
  locations,
}: NewItemDialogProps) {
  const router = useRouter()
  const supabase = createClient()

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [generatingCode, setGeneratingCode] = useState(false)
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

  // Recalcular el correlativo cada vez que se abre el modal o cambia la categoría
  useEffect(() => {
    if (!open) return

    const fetchNextCode = async () => {
      setGeneratingCode(true)
      const selectedCat = categories.find((c) => c.id === categoryId)
      const prefix = getPrefixByCategory(selectedCat?.name)

      const { data } = await supabase
        .from('items')
        .select('code')
        .eq('module_id', moduleId)
        .ilike('code', `${prefix}-%`)

      let maxNumber = 0
      if (data && data.length > 0) {
        data.forEach((row) => {
          const match = row.code.match(/-(\d+)$/)
          if (match) {
            const num = parseInt(match[1], 10)
            if (num > maxNumber) maxNumber = num
          }
        })
      }

      const nextFormatted = `${prefix}-${String(maxNumber + 1).padStart(3, '0')}`
      setCode(nextFormatted)
      setGeneratingCode(false)
    }

    fetchNextCode()
  }, [open, categoryId, moduleId, categories, supabase])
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
        const fileExt = photoFile.name.split('.').pop() || 'jpg'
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
            El código correlativo se genera automáticamente según el módulo.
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
              <Label htmlFor="code">
                Código / QR {generatingCode ? '(Calculando...)' : '(Automático)'} *
              </Label>
              <Input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="h-10 uppercase font-mono font-semibold bg-slate-50"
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

          {/* Captura de foto con cámara o galería */}
          <div className="space-y-2">
            <Label>Fotografía del equipo (opcional)</Label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-[#202630] cursor-pointer">
                <Camera className="w-4 h-4 text-[#E87524]" />
                <span>Tomar foto</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>

              <label className="flex items-center justify-center gap-2 h-10 px-3 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-[#202630] cursor-pointer">
                <ImagePlus className="w-4 h-4 text-slate-600" />
                <span>Subir archivo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
              </label>
            </div>
            {photoFile && (
              <p className="text-xs text-emerald-700 font-medium truncate">
                Foto lista: {photoFile.name}
              </p>
            )}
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
              disabled={loading || generatingCode}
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
