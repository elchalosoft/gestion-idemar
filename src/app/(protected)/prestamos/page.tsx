import { createClient } from '@/lib/supabase/server'
import { LoansClient } from '@/components/loans/loans-client'

export default async function PrestamosPage() {
  const supabase = await createClient()

  const [{ data: loans }, { data: availableItems }] = await Promise.all([
    supabase
      .from('loans')
      .select('*, items(id, name, code), profiles(full_name)')
      .order('status', { ascending: true })
      .order('loan_date', { ascending: false }),
    supabase
      .from('items')
      .select('id, module_id, code, name, quantity')
      .eq('status', 'operativo')
      .gt('quantity', 0)
      .order('name'),
  ])

  return (
    <LoansClient
      loans={loans ?? []}
      availableItems={availableItems ?? []}
    />
  )
}
