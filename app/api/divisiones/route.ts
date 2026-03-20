import { NextResponse } from 'next/server'
import { saveDivision } from '@/lib/divisiones-repository'
import { divisionWriteSchema } from '@/lib/server-operation-schemas'
import { getErrorMessage } from '@/lib/utils'

export async function POST(request: Request) {
  try {
    const payload = divisionWriteSchema.parse(await request.json())
    await saveDivision(payload)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar la división') },
      { status: 400 }
    )
  }
}
