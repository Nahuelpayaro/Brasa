import { getErrorMessage } from '@/lib/utils'

async function parseJsonResponse(response: Response) {
  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `La operación falló con estado ${response.status}`
    throw new Error(message)
  }

  return data
}

export async function postJson<TBody, TResponse = void>(url: string, body: TBody): Promise<TResponse> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    return (await parseJsonResponse(response)) as TResponse
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos completar la operación'))
  }
}

export async function putJson<TBody, TResponse = void>(url: string, body: TBody): Promise<TResponse> {
  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    return (await parseJsonResponse(response)) as TResponse
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos completar la operación'))
  }
}

export async function deleteJson(url: string): Promise<void> {
  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    })

    await parseJsonResponse(response)
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos completar la operación'))
  }
}
