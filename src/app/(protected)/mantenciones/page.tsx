import { createClient } from '@/lib/supabase/server'
import { MaintenanceClient } from '@/components/maintenance/maintenance-client'

export default async function MantencionesPage() {
  const supabase = await createClient()

  const [{ data: maintenances }, { data: items }] = await Promise.all([
    supabase
      .from('maintenance')
      .select('*, items(id, name, code)')
      .order('is_completed', { ascending: true })
      .order('start_date', { ascending: false }),
    supabase
      .from('items')
      .select('id, module_id, code, name, status')
      .neq('status', 'dado_de_baja')
      .order('name'),
  ])

  return (
    <MaintenanceClient
      maintenances={maintenances ?? []}
      items={items ?? []}
    />
  )
}
