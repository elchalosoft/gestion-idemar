import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Package,
  CheckCircle2,
  Wrench,
  HandCoins,
  Music,
  Zap,
  Fish,
  HeartPulse,
  BookOpen,
  Building2,
  ArrowRight,
  Clock,
} from 'lucide-react'

const moduleIcons: Record<string, React.ElementType> = {
  'musica-amplificacion': Music,
  electricidad: Zap,
  acuicultura: Fish,
  enfermeria: HeartPulse,
  biblioteca: BookOpen,
  infraestructura: Building2,
}

export default async function DashboardPage() {
  const supabase = await createClient()

  // Consultas paralelas en tiempo real a Supabase
  const [
    { data: modules },
    { data: items },
    { count: activeMaintenanceCount },
    { count: activeLoansCount },
    { data: recentMovements },
  ] = await Promise.all([
    supabase.from('modules').select('*').order('created_at', { ascending: true }),
    supabase.from('items').select('id, status, quantity'),
    supabase
      .from('maintenance')
      .select('*', { count: 'exact', head: true })
      .eq('is_completed', false),
    supabase
      .from('loans')
      .select('*', { count: 'exact', head: true })
      .in('status', ['activo', 'atrasado']),
    supabase
      .from('stock_movements')
      .select('id, movement_type, quantity, reason, created_at, items(name)')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const totalItems = items?.length ?? 0
  const operativeItems =
    items?.filter((i) => i.status === 'operativo').length ?? 0

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#202630]">
            Resumen General
          </h1>
          <p className="text-sm text-[#697586]">
            Control institucional de inventario, mantenciones y recursos
          </p>
        </div>
        <Button asChild className="bg-[#E87524] hover:bg-[#d16317] text-white">
          <Link href="/inventario">
            Ir al Inventario
            <ArrowRight className="ml-2 w-4 h-4" />
          </Link>
        </Button>
      </div>

      {/* 4 Tarjetas de Resumen (KPIs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#697586] uppercase">
              Total Artículos
            </CardTitle>
            <Package className="w-4 h-4 text-[#202630]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#202630]">{totalItems}</div>
            <p className="text-xs text-[#697586] mt-1">Fichas registradas</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#697586] uppercase">
              Operativos
            </CardTitle>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{operativeItems}</div>
            <p className="text-xs text-[#697586] mt-1">Disponibles para uso</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#697586] uppercase">
              Mantenciones
            </CardTitle>
            <Wrench className="w-4 h-4 text-[#E87524]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#E87524]">
              {activeMaintenanceCount ?? 0}
            </div>
            <p className="text-xs text-[#697586] mt-1">En curso o pendientes</p>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium text-[#697586] uppercase">
              Préstamos Activos
            </CardTitle>
            <HandCoins className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {activeLoansCount ?? 0}
            </div>
            <p className="text-xs text-[#697586] mt-1">Equipos en préstamo</p>
          </CardContent>
        </Card>
      </div>

      {/* Módulos Institucionales */}
      <div>
        <h2 className="text-lg font-semibold text-[#202630] mb-3">
          Módulos Institucionales
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules?.map((mod) => {
            const Icon = moduleIcons[mod.slug] ?? Package
            return (
              <Card
                key={mod.id}
                className={`border transition-all ${
                  mod.is_active
                    ? 'bg-white border-[#E87524]/40 shadow-sm hover:shadow-md'
                    : 'bg-slate-50/80 border-slate-200 opacity-75'
                }`}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className={`p-2.5 rounded-xl ${
                        mod.is_active
                          ? 'bg-[#E87524] text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <Badge
                      variant={mod.is_active ? 'default' : 'secondary'}
                      className={
                        mod.is_active
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-slate-200 text-slate-600'
                      }
                    >
                      {mod.is_active ? 'Activo' : 'Próximamente'}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-[#202630]">{mod.name}</h3>
                  <p className="text-xs text-[#697586] mt-1 line-clamp-2">
                    {mod.description}
                  </p>
                  {mod.is_active && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="w-full mt-4 border-[#E87524] text-[#E87524] hover:bg-[#E87524] hover:text-white"
                    >
                      <Link href={`/inventario?modulo=${mod.slug}`}>
                        Abrir Módulo
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Actividad Reciente */}
      <Card className="bg-white border-slate-200">
        <CardHeader>
          <CardTitle className="text-base font-semibold text-[#202630] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#E87524]" />
            Últimos Movimientos de Stock
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!recentMovements || recentMovements.length === 0 ? (
            <p className="text-sm text-[#697586] py-4 text-center">
              Aún no hay movimientos registrados. Comienza agregando artículos en el inventario.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentMovements.map((mov: any) => (
                <div
                  key={mov.id}
                  className="py-3 flex items-center justify-between text-sm"
                >
                  <div>
                    <p className="font-medium text-[#202630]">
                      {mov.items?.name ?? 'Artículo'}
                    </p>
                    <p className="text-xs text-[#697586]">{mov.reason}</p>
                  </div>
                  <Badge variant="outline" className="uppercase text-xs">
                    {mov.movement_type} ({mov.quantity})
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
