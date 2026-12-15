import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { QrLabelsClient } from '@/components/inventory/qr-labels-client'

export default async function EtiquetasQrPage() {
  const supabase = await createClient()
  const headersList = await headers()
  const host = headersList.get('host') ?? 'localhost:3000'
  const protocol = host.includes('localhost') ? 'http' : 'https'
  const baseUrl = `${protocol}://${host}`

  const { data: items } = await supabase
    .from('items')
    .select('id, code, name, brand, model, locations(name)')
    .neq('status', 'dado_de_baja')
    .order('code', { ascending: true })

  const formattedItems = (items ?? []).map((item: any) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    brand: item.brand,
    model: item.model,
    locations: Array.isArray(item.locations)
      ? item.locations[0] ?? null
      : item.locations ?? null,
  }))

  return <QrLabelsClient items={formattedItems} baseUrl={baseUrl} />
}
