'use client'

import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ScanLine, AlertCircle } from 'lucide-react'

interface QrScannerDialogProps {
  onScanSuccess: (decodedCode: string) => void
}

export function QrScannerDialog({ onScanSuccess }: QrScannerDialogProps) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scannerRef = useRef<Html5Qrcode | null>(null)

  useEffect(() => {
    if (!open) return

    let isMounted = true
    const elementId = 'idemar-qr-reader'

    const startScanner = async () => {
      // Pequeña espera para asegurar que el modal ya montó el contenedor en pantalla
      await new Promise((res) => setTimeout(res, 250))
      if (!isMounted) return

      try {
        setError(null)
        const html5QrCode = new Html5Qrcode(elementId)
        scannerRef.current = html5QrCode

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
          },
          (decodedText) => {
            // Extraer el código (ej. MUS-001) si el QR contiene la URL completa
            let extractedCode = decodedText.trim()
            try {
              const url = new URL(decodedText)
              const qParam = url.searchParams.get('q')
              if (qParam) extractedCode = qParam
            } catch {
              // No es URL, usar texto directo
            }

            html5QrCode
              .stop()
              .then(() => {
                html5QrCode.clear()
                scannerRef.current = null
                setOpen(false)
                onScanSuccess(extractedCode)
              })
              .catch(() => {
                setOpen(false)
                onScanSuccess(extractedCode)
              })
          },
          () => {
            // Ignorar lecturas vacías mientras enfoca
          }
        )
      } catch (err: any) {
        if (isMounted) {
          setError(
            'No se pudo acceder a la cámara. Verifica los permisos del navegador o que estés usando HTTPS.'
          )
        }
      }
    }

    startScanner()

    return () => {
      isMounted = false
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => {})
      }
    }
  }, [open, onScanSuccess])
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-11 border-[#202630] text-[#202630] hover:bg-slate-100 font-medium"
        >
          <ScanLine className="w-4 h-4 mr-2 text-[#E87524]" />
          Escanear QR
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="text-[#202630] flex items-center gap-2">
            <ScanLine className="w-5 h-5 text-[#E87524]" />
            Escanear Etiqueta QR
          </DialogTitle>
          <DialogDescription className="text-[#697586]">
            Apunta la cámara hacia el código QR del equipo o instrumento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {error ? (
            <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border-2 border-[#202630] bg-black min-h-[260px] flex items-center justify-center">
              <div id="idemar-qr-reader" className="w-full" />
            </div>
          )}

          <div className="flex justify-end">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cerrar cámara
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
