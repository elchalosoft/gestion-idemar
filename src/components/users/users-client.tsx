'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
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
import {
  Shield,
  UserPlus,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Ban,
} from 'lucide-react'

const roleLabels: Record<string, { label: string; color: string }> = {
  admin: {
    label: 'Administrador',
    color: 'bg-[#E87524]/15 text-[#E87524] border-[#E87524]/30',
  },
  encargado: {
    label: 'Encargado',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  consulta: {
    label: 'Consulta',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
}

interface UsersClientProps {
  profiles: any[]
  modules: { id: string; name: string; slug: string; is_active: boolean }[]
  memberships: any[]
}

export function UsersClient({ profiles, modules, memberships }: UsersClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [selectedUser, setSelectedUser] = useState<any | null>(null)
  const [moduleId, setModuleId] = useState('')
  const [role, setRole] = useState<'admin' | 'encargado' | 'consulta'>('encargado')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAssignPermission = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedUser || !moduleId) return

    setLoading(true)
    setError(null)

    const { error: upsertError } = await supabase
      .from('module_memberships')
      .upsert(
        {
          user_id: selectedUser.id,
          module_id: moduleId,
          role,
        },
        { onConflict: 'user_id,module_id' }
      )

    setLoading(false)

    if (upsertError) {
      setError(upsertError.message || 'No se pudo asignar el permiso.')
      return
    }

    setModuleId('')
    setSelectedUser(null)
    router.refresh()
  }

  const handleRemoveMembership = async (membershipId: string) => {
    await supabase.from('module_memberships').delete().eq('id', membershipId)
    router.refresh()
  }

  const handleToggleActive = async (profile: any) => {
    await supabase
      .from('profiles')
      .update({ is_active: !profile.is_active })
      .eq('id', profile.id)
    router.refresh()
  }
  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
          Usuarios y Permisos
        </h1>
        <p className="text-sm text-[#697586]">
          Asigna roles por módulo institucional y administra el estado de cada cuenta
        </p>
      </div>

      {/* Nota sobre creación de cuentas */}
      <Card className="bg-amber-50/70 border-amber-200">
        <CardContent className="p-4 text-xs text-amber-900">
          <strong>Nota institucional:</strong> Para registrar una cuenta nueva, créala primero en{' '}
          <strong>Supabase → Authentication → Users</strong>; aparecerá aquí automáticamente para
          asignarle sus módulos y permisos.
        </CardContent>
      </Card>

      {/* Lista de Usuarios */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {profiles.map((profile) => {
          const userMemberships = memberships.filter((m) => m.user_id === profile.id)

          return (
            <Card key={profile.id} className="bg-white border-slate-200 flex flex-col justify-between">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-[#202630]">{profile.full_name}</h3>
                      {profile.is_superadmin && (
                        <Badge className="bg-[#202630] text-white text-[10px]">
                          <Shield className="w-3 h-3 mr-1 text-[#E87524]" />
                          Superadmin
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#697586]">{profile.email}</p>
                  </div>

                  <Badge
                    variant="outline"
                    className={
                      profile.is_active
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-red-100 text-red-800 border-red-200'
                    }
                  >
                    {profile.is_active ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Activo
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Ban className="w-3 h-3" /> Desactivado
                      </span>
                    )}
                  </Badge>
                </div>

                {/* Permisos por módulo */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-[#697586] block">
                    Módulos asignados:
                  </span>
                  {profile.is_superadmin ? (
                    <p className="text-xs text-[#202630] bg-slate-50 px-3 py-2 rounded-md border border-slate-100">
                      Acceso global a todos los módulos institucionales.
                    </p>
                  ) : userMemberships.length === 0 ? (
                    <p className="text-xs text-[#697586] italic">
                      Sin módulos asignados aún.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {userMemberships.map((m) => {
                        const rInfo = roleLabels[m.role] ?? roleLabels.consulta
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-md border border-slate-100"
                          >
                            <span className="font-medium text-[#202630]">
                              {m.modules?.name}
                            </span>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={rInfo.color}>
                                {rInfo.label}
                              </Badge>
                              <button
                                type="button"
                                onClick={() => handleRemoveMembership(m.id)}
                                className="text-slate-400 hover:text-red-600"
                                title="Quitar acceso"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </CardContent>

              {!profile.is_superadmin && (
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleActive(profile)}
                    className="text-xs"
                  >
                    {profile.is_active ? 'Desactivar cuenta' : 'Reactivar cuenta'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSelectedUser(profile)}
                    className="bg-[#E87524] hover:bg-[#d16317] text-white text-xs"
                  >
                    <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                    Asignar Módulo
                  </Button>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      {/* Modal Asignar Permiso */}
      <Dialog open={!!selectedUser} onOpenChange={(o) => !o && setSelectedUser(null)}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#202630]">Asignar Módulo y Rol</DialogTitle>
            <DialogDescription className="text-[#697586]">
              Usuario: <strong>{selectedUser?.full_name}</strong>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAssignPermission} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Módulo institucional *</Label>
              <Select value={moduleId} onValueChange={setModuleId}>
                <SelectTrigger className="h-10">
                  <SelectValue placeholder="Selecciona un módulo..." />
                </SelectTrigger>
                <SelectContent>
                  {modules.map((mod) => (
                    <SelectItem key={mod.id} value={mod.id}>
                      {mod.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Nivel de permiso *</Label>
              <Select
                value={role}
                onValueChange={(v: 'admin' | 'encargado' | 'consulta') => setRole(v)}
              >
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrador (Control total del módulo)</SelectItem>
                  <SelectItem value="encargado">Encargado (Registra y actualiza stock)</SelectItem>
                  <SelectItem value="consulta">Consulta (Solo lectura)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedUser(null)}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={loading || !moduleId}
                className="bg-[#E87524] hover:bg-[#d16317] text-white"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar Permiso
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
