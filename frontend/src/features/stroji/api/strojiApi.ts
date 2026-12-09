import { apiFetch } from '../../../api/apiClient'
import { readApiError } from '../../../api/readApiError'
import type { Stroj } from '../../delovni-nalogi/models/stroj'
import type { StrojFormValues } from '../models/strojForm'

export async function pridobiStroje(signal?: AbortSignal): Promise<Stroj[]> {
  const response = await apiFetch('/api/stroji', { signal })

  if (!response.ok) {
    throw await readApiError(response, 'Strojev ni bilo mogoče naložiti.')
  }

  return response.json()
}

export async function ustvariStroj(podatki: StrojFormValues, signal?: AbortSignal): Promise<Stroj> {
  const response = await apiFetch('/api/stroji', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(podatki),
    signal,
  })

  if (!response.ok) {
    throw await readApiError(response, 'Stroja ni bilo mogoče ustvariti.')
  }

  return response.json()
}

export async function posodobiStroj(id: number, podatki: StrojFormValues, signal?: AbortSignal): Promise<void> {
  const response = await apiFetch(`/api/stroji/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(podatki),
    signal,
  })

  if (!response.ok) {
    throw await readApiError(response, 'Stroja ni bilo mogoče shraniti.')
  }
}
