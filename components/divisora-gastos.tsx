'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ArrowRight, Calculator, CheckCircle, Save } from 'lucide-react'
import { getGastos, saveGastos } from '@/lib/asados-store'

interface Deuda {
  de: string
  a: string
  monto: number
}

function calcularLiquidacion(pagos: { nombre: string; monto: number }[]): Deuda[] {
  const total = pagos.reduce((s, p) => s + p.monto, 0)
  if (total === 0 || pagos.length < 2) return []

  const share = total / pagos.length
  const sorted = pagos
    .map((p) => ({ nombre: p.nombre, saldo: Math.round((p.monto - share) * 100) / 100 }))
    .sort((a, b) => a.saldo - b.saldo)

  const deudas: Deuda[] = []
  let i = 0
  let j = sorted.length - 1

  while (i < j) {
    const monto = Math.min(Math.abs(sorted[i].saldo), sorted[j].saldo)
    if (monto > 0.5) {
      deudas.push({ de: sorted[i].nombre, a: sorted[j].nombre, monto: Math.round(monto) })
    }
    sorted[i].saldo += monto
    sorted[j].saldo -= monto
    if (Math.abs(sorted[i].saldo) < 0.5) i++
    if (Math.abs(sorted[j].saldo) < 0.5) j--
  }

  return deudas
}

export function DivisoraGastos({ asadoId, asistentes }: { asadoId: string; asistentes: string[] }) {
  const [montos, setMontos] = useState<Record<string, string>>(() =>
    Object.fromEntries(asistentes.map((a) => [a, '']))
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getGastos(asadoId)
      .then((gastos) => {
        setMontos((prev) => {
          const updated = { ...prev }
          gastos.forEach((g) => {
            if (asistentes.includes(g.nombre) && g.monto_total > 0) {
              updated[g.nombre] = String(g.monto_total)
            }
          })
          return updated
        })
      })
      .finally(() => setIsLoading(false))
  }, [asadoId, asistentes])

  const pagos = useMemo(
    () => asistentes.map((a) => ({ nombre: a, monto: parseFloat(montos[a] || '0') || 0 })),
    [asistentes, montos]
  )

  const total = useMemo(() => pagos.reduce((s, p) => s + p.monto, 0), [pagos])
  const share = asistentes.length > 0 ? total / asistentes.length : 0
  const deudas = useMemo(() => calcularLiquidacion(pagos), [pagos])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await saveGastos(asadoId, pagos.filter((p) => p.monto > 0))
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) return null

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calculator className="h-4 w-4 text-primary" />
          Divisora de gastos
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        {/* Inputs por persona */}
        <div className="space-y-2">
          {asistentes.map((nombre) => (
            <div key={nombre} className="flex items-center gap-3">
              <span className="text-sm flex-1 truncate">{nombre}</span>
              <div className="relative w-36">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">
                  $
                </span>
                <Input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={montos[nombre] ?? ''}
                  onChange={(e) => {
                    setSaved(false)
                    setMontos((prev) => ({ ...prev, [nombre]: e.target.value }))
                  }}
                  className="pl-7 h-9 text-sm rounded-lg"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Resumen y liquidación */}
        {total > 0 && (
          <>
            <div className="flex justify-between text-xs text-muted-foreground border-t border-border/50 pt-3">
              <span>
                Total: <strong className="text-foreground">${total.toLocaleString('es-AR')}</strong>
              </span>
              <span>
                Parte igualitaria:{' '}
                <strong className="text-foreground">${Math.round(share).toLocaleString('es-AR')}</strong>
              </span>
            </div>

            {deudas.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Quién le debe a quién
                </p>
                {deudas.map((d, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 text-sm bg-muted/40 rounded-lg px-3 py-2.5"
                  >
                    <span className="font-medium truncate">{d.de}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="font-medium truncate">{d.a}</span>
                    <span className="ml-auto font-semibold text-primary shrink-0">
                      ${d.monto.toLocaleString('es-AR')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-center text-muted-foreground py-1">
                Todos pusieron lo mismo 🎉
              </p>
            )}
          </>
        )}

        <Button
          onClick={handleSave}
          disabled={isSaving || total === 0}
          size="sm"
          variant={saved ? 'outline' : 'default'}
          className="w-full rounded-lg gap-2"
        >
          {saved ? (
            <>
              <CheckCircle className="h-4 w-4" />
              Guardado
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              {isSaving ? 'Guardando...' : 'Guardar gastos'}
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
