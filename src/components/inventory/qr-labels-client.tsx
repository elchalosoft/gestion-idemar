'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Printer, Search, CheckSquare, Square, ShieldCheck } from 'lucide-react'

interface QrLabelsClientProps {
  items: {
    id: string
    code: string
    name: string
    brand: string | null
    model: string | null
    locations: { name: string } | null
  }[]
  baseUrl: string
}

export function QrLabelsClient({ items, baseUrl }: QrLabelsClientProps) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>(items.map((i) => i.id))

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.code.toLowerCase().includes(search.toLowerCase())
  )

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const toggleAll = () => {
    if (selectedIds.length === filteredItems.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(filteredItems.map((i) => i.id))
    }
  }

  const itemsToPrint = items.filter((i) => selectedIds.includes(i.id))

  const handlePrint = () => {
    window.print()
  }
  return (
    <div className="space-y-6">
      {/* Controles (se ocultan al imprimir) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
              Etiquetas QR del Inventario
            </h1>
            <p className="text-sm text-[#697586]">
              Selecciona los equipos y presiona imprimir para generar etiquetas autoadhesivas
            </p>
          </div>
          <Button
            onClick={handlePrint}
            disabled={itemsToPrint.length === 0}
            className="bg-[#E87524] hover:bg-[#d16317] text-white h-11 font-medium"
          >
            <Printer className="w-4 h-4 mr-2" />
            Imprimir ({itemsToPrint.length} etiquetas)
          </Button>
        </div>

        <Card className="bg-white border-slate-200">
          <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-3.5 text-[#697586]" />
              <Input
                placeholder="Filtrar equipos por nombre o código..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-11 bg-white"
              />
            </div>

            <Button type="button" variant="outline" onClick={toggleAll} className="w-full sm:w-auto">
              {selectedIds.length === filteredItems.length && filteredItems.length > 0 ? (
                <>
                  <CheckSquare className="w-4 h-4 mr-2 text-[#E87524]" />
                  Deseleccionar todos
                </>
              ) : (
                <>
                  <Square className="w-4 h-4 mr-2" />
                  Seleccionar todos ({filteredItems.length})
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Cuadrícula de Etiquetas */}
      {filteredItems.length === 0 ? (
        <Card className="bg-white border-slate-200 print:hidden">
          <CardContent className="py-12 text-center text-[#697586]">
            No hay artículos registrados para generar etiquetas QR.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 gap-4 print:gap-3">
          {filteredItems.map((item) => {
            const isSelected = selectedIds.includes(item.id)
            // Al escanear con la cámara del celular abre directo el inventario filtrado por ese código
            const qrValue = `${baseUrl}/inventario?q=${encodeURIComponent(item.code)}`

            return (
              <div
                key={item.id}
                onClick={() => toggleSelect(item.id)}
                className={`cursor-pointer rounded-xl border-2 p-3.5 bg-white transition-all flex items-center gap-3.5 break-inside-avoid ${
                  isSelected
                    ? 'border-[#202630] shadow-sm'
                    : 'border-slate-200 opacity-45 print:hidden'
                }`}
              >
                {/* Código QR */}
                <div className="p-1.5 bg-white border border-slate-200 rounded-lg shrink-0">
                  <QRCodeSVG
                    value={qrValue}
                    size={84}
                    level="M"
                    fgColor="#202630"
                    bgColor="#FFFFFF"
                  />
                </div>

                {/* Datos Institucionales de la Etiqueta */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#E87524]">
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                    <span>IDEMAR · INVENTARIO</span>
                  </div>
                  <div className="font-mono font-extrabold text-base text-[#202630] leading-tight mt-0.5">
                    {item.code}
                  </div>
                  <p className="text-xs font-semibold text-[#202630] line-clamp-2 mt-0.5">
                    {item.name}
                  </p>
                  <p className="text-[10px] text-[#697586] truncate mt-1">
                    {item.locations?.name ?? 'Música y Amplificación'}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
