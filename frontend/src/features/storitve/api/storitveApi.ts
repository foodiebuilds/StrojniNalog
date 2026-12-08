import { apiFetch } from '../../../api/apiClient'
import { readApiError } from '../../../api/readApiError'
import type { VrstaStoritve } from '../../narocila/models/vrstaStoritve'
import type { StoritevFormValues } from '../models/storitevForm'

export async function pridobiStoritve(signal?: AbortSignal): Promise<VrstaStoritve[]> {
  const response = await apiFetch('/api/vrste-storitev', { signal })

  if (!response.ok) {
    throw await readApiError(response, 'Storitev ni bilo mogoče naložiti.')
  }

  return response.json()
}

export async function ustvariStoritev(podatki: StoritevFormValues, signal?: AbortSignal): Promise<VrstaStoritve> {
  const response = await apiFetch('/api/vrste-storitev', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(podatki),
    signal,
  })

  if (!response.ok) {
    throw await readApiError(response, 'Storitve ni bilo mogoče ustvariti.')
  }

  return response.json()
}

export async function posodobiStoritev(id: number, podatki: StoritevFormValues, signal?: AbortSignal): Promise<void> {
  const response = await apiFetch(`/api/vrste-storitev/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(podatki),
    signal,
  })

  if (!response.ok) {
    throw await readApiError(response, 'Storitve ni bilo mogoče shraniti.')
  }
}
