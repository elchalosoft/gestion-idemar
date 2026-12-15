import { createClient } from '@/lib/supabase/server'
import { MovementsClient } from '@/components/movements/movements-client'

export default async function MovimientosPage() {
  const supabase = await createClient()

  const [{ data: movements }, { data: activeItems }] = await Promise.all([
    supabase
      .from('stock_movements')
      .select('*, items(name, code), profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('items')
      .select('id, code, name, quantity')
      .neq('status', 'dado_de_baja')
      .gt('quantity', 0)
      .order('name'),
  ])

  return (
    <MovementsClient
      movements={movements ?? []}
      activeItems={activeItems ?? []}
    />
  )
}
