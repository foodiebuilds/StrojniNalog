import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../../api/ApiError'
import { Button } from '../../../components/ui/Button'
import { InputField } from '../../../components/ui/InputField'
import { SelectField } from '../../../components/ui/SelectField'
import { TextareaField } from '../../../components/ui/TextareaField'
import type { VrstaStoritve } from '../../narocila/models/vrstaStoritve'
import { posodobiStoritev, ustvariStoritev } from '../api/storitveApi'
import type { StoritevFormErrors, StoritevFormValues } from '../models/storitevForm'
import { validirajStoritev } from '../validation/storitevValidation'
import '../../narocila/components/NarociloForm.css'

const prazneVrednosti: StoritevFormValues = { naziv: '', opis: '', aktivna: true }

interface StoritevFormProps {
  storitev: VrstaStoritve | null
  onShranjeno: () => void
  onPreklici: () => void
}

export function StoritevForm({ storitev, onShranjeno, onPreklici }: StoritevFormProps) {
  const [values, setValues] = useState<StoritevFormValues>(
    storitev
      ? { naziv: storitev.naziv, opis: storitev.opis ?? '', aktivna: storitev.aktivna }
      : prazneVrednosti,
  )
  const [errors, setErrors] = useState<StoritevFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function setField<K extends keyof StoritevFormValues>(field: K, value: StoritevFormValues[K]) {
    setValues(previous => ({ ...previous, [field]: value }))
    setErrors({})
    setSubmitError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const validationErrors = validirajStoritev(values)
    setErrors(validationErrors)
    setSubmitError(null)

    if (validationErrors.naziv) {
      return
    }

    const podatki = { naziv: values.naziv.trim(), opis: values.opis.trim(), aktivna: values.aktivna }
    setIsSubmitting(true)

    try {
      if (storitev) {
        await posodobiStoritev(storitev.id, podatki)
      } else {
        await ustvariStoritev(podatki)
        setValues(prazneVrednosti)
      }

      onShranjeno()
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setSubmitError('Storitve ni bilo mogoče shraniti. Preverite povezavo.')
      } else if (error.status === 400) {
        setErrors({ naziv: Object.values(error.errors).flat()[0] ?? 'Vnesite naziv storitve.' })
      } else if (error.status === 403) {
        setSubmitError('Za urejanje storitev nimate dovoljenja.')
      } else if (error.status === 404) {
        setSubmitError('Storitev ne obstaja. Osvežite seznam.')
      } else {
        setSubmitError(error.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="narocilo-form" onSubmit={event => void handleSubmit(event)} noValidate>
      <fieldset className="narocilo-fields" disabled={isSubmitting}>
        <legend className="narocilo-legend">{storitev ? 'Uredi storitev' : 'Nova storitev'}</legend>
        <InputField
          label="Naziv"
          name="naziv"
          value={values.naziv}
          error={errors.naziv}
          onChange={event => setField('naziv', event.target.value)}
          required
        />
        <TextareaField
          label="Opis"
          name="opis"
          value={values.opis}
          onChange={event => setField('opis', event.target.value)}
        />
        {storitev && (
          <SelectField
            label="Stanje"
            name="aktivna"
            hint="Neaktivne storitve ni mogoče izbrati pri novem naročilu."
            value={values.aktivna ? 'aktivna' : 'neaktivna'}
            onChange={event => setField('aktivna', event.target.value === 'aktivna')}
          >
            <option value="aktivna">Aktivna</option>
            <option value="neaktivna">Neaktivna</option>
          </SelectField>
        )}
      </fieldset>
      {submitError && (
        <p className="narocilo-submit-error" role="alert">{submitError}</p>
      )}
      <div className="narocilo-form-actions">
        <Button type="submit" loading={isSubmitting} loadingText="Shranjevanje …">
          Shrani
        </Button>
        {storitev && (
          <Button variant="secondary" onClick={onPreklici} disabled={isSubmitting}>
            Prekliči
          </Button>
        )}
      </div>
    </form>
  )
}
