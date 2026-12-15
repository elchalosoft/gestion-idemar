'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) {
      setError('Correo o contraseña incorrectos. Verifica tus credenciales.')
      setLoading(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  const handleResetPassword = async () => {
    if (!email) {
      setError('Ingresa tu correo institucional arriba para enviarte el enlace de recuperación.')
      return
    }

    setResetLoading(true)
    setError(null)
    setMessage(null)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })

    setResetLoading(false)

    if (resetError) {
      setError('No se pudo enviar el correo de recuperación. Intenta nuevamente.')
      return
    }

    setMessage('Se envió un enlace de recuperación a tu correo institucional.')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F6F8] px-4">
      {/* Encabezado Institucional */}
      <div className="mb-6 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#202630] text-white shadow-md mb-3">
          <ShieldCheck className="w-8 h-8 text-[#E87524]" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
          Gestión <span className="text-[#E87524]">IDEMAR</span>
        </h1>
        <p className="text-sm text-[#697586] mt-1">
          Sistema Institucional de Inventario y Recursos · Chonchi
        </p>
      </div>

      {/* Tarjeta de Acceso */}
      <Card className="w-full max-w-md border-slate-200 shadow-lg bg-white">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl text-[#202630]">Iniciar Sesión</CardTitle>
          <CardDescription className="text-[#697586]">
            Ingresa con tu cuenta institucional autorizada
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="flex items-start gap-2 p-3 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#202630]">
                Correo electrónico
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="usuario@idemar.cl"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 bg-white"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-[#202630]">
                  Contraseña
                </Label>
                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={resetLoading}
                  className="text-xs font-medium text-[#E87524] hover:underline disabled:opacity-50"
                >
                  {resetLoading ? 'Enviando...' : '¿Olvidaste tu contraseña?'}
                </button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 bg-white"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-[#E87524] hover:bg-[#d16317] text-white font-semibold text-base transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verificando acceso...
                </>
              ) : (
                'Ingresar al Sistema'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="mt-6 text-xs text-[#697586] text-center">
        Instituto del Mar &ldquo;Capitán Williams&rdquo; · Uso interno autorizado
      </p>
    </div>
  )
}
