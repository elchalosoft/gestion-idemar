import { createClient } from '@/lib/supabase/server'
import { InventoryClient } from '@/components/inventory/inventory-client'

export default async function InventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ modulo?: string }>
}) {
  const params = await searchParams
  const slug = params.modulo ?? 'musica-amplificacion'

  const supabase = await createClient()

  const { data: activeModule } = await supabase
    .from('modules')
    .select('id, name, slug')
    .eq('slug', slug)
    .single()

  if (!activeModule) {
    return (
      <div className="p-6 bg-white rounded-lg border border-slate-200">
        <p className="text-[#202630] font-medium">Módulo no encontrado.</p>
      </div>
    )
  }

  const [{ data: items }, { data: categories }, { data: locations }] = await Promise.all([
    supabase
      .from('items')
      .select('*, categories(name), locations(name)')
      .eq('module_id', activeModule.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('categories')
      .select('id, name')
      .eq('module_id', activeModule.id)
      .order('name'),
    supabase
      .from('locations')
      .select('id, name')
      .eq('module_id', activeModule.id)
      .order('name'),
  ])

  return (
    <InventoryClient
      module={activeModule}
      items={items ?? []}
      categories={categories ?? []}
      locations={locations ?? []}
    />
  )
}
