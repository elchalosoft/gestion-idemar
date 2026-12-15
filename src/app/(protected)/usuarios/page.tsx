import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { UsersClient } from '@/components/users/users-client'

export default async function UsuariosPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Verificar que sea superadministrador
  const { data: currentProfile } = await supabase
    .from('profiles')
    .select('is_superadmin')
    .eq('id', user.id)
    .single()

  if (!currentProfile?.is_superadmin) {
    redirect('/dashboard')
  }

  const [{ data: profiles }, { data: modules }, { data: memberships }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('modules')
        .select('id, name, slug, is_active')
        .order('created_at', { ascending: true }),
      supabase
        .from('module_memberships')
        .select('*, modules(name)'),
    ])

  return (
    <UsersClient
      profiles={profiles ?? []}
      modules={modules ?? []}
      memberships={memberships ?? []}
    />
  )
}
