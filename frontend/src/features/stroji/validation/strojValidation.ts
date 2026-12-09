import type { StrojFormErrors, StrojFormValues } from '../models/strojForm'

export function validirajStroj(values: StrojFormValues): StrojFormErrors {
  const errors: StrojFormErrors = {}

  if (!values.oznaka.trim()) {
    errors.oznaka = 'Vnesite oznako stroja.'
  }

  if (!values.naziv.trim()) {
    errors.naziv = 'Vnesite naziv stroja.'
  }

  return errors
}
