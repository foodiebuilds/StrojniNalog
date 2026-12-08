import type { StoritevFormErrors, StoritevFormValues } from '../models/storitevForm'

export function validirajStoritev(values: StoritevFormValues): StoritevFormErrors {
  const errors: StoritevFormErrors = {}

  if (!values.naziv.trim()) {
    errors.naziv = 'Vnesite naziv storitve.'
  }

  return errors
}
