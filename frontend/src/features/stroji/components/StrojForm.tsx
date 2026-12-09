import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '../../../api/ApiError'
import { Button } from '../../../components/ui/Button'
import { InputField } from '../../../components/ui/InputField'
import { SelectField } from '../../../components/ui/SelectField'
import { TextareaField } from '../../../components/ui/TextareaField'
import type { Stroj } from '../../delovni-nalogi/models/stroj'
import { posodobiStroj, ustvariStroj } from '../api/strojiApi'
import type { StrojFormErrors, StrojFormValues } from '../models/strojForm'
import { validirajStroj } from '../validation/strojValidation'
import '../../narocila/components/NarociloForm.css'

const prazneVrednosti: StrojFormValues = { oznaka: '', naziv: '', opis: '', razpolozljiv: true }

interface StrojFormProps {
  stroj: Stroj | null
  onShranjeno: () => void
  onPreklici: () => void
}

export function StrojForm({ stroj, onShranjeno, onPreklici }: StrojFormProps) {
  const [values, setValues] = useState<StrojFormValues>(
    stroj
      ? { oznaka: stroj.oznaka, naziv: stroj.naziv, opis: stroj.opis ?? '', razpolozljiv: stroj.razpolozljiv }
      : prazneVrednosti,
  )
  const [errors, setErrors] = useState<StrojFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function setField<K extends keyof StrojFormValues>(field: K, value: StrojFormValues[K]) {
    setValues(previous => ({ ...previous, [field]: value }))
    setErrors({})
    setSubmitError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const validationErrors = validirajStroj(values)
    setErrors(validationErrors)
    setSubmitError(null)

    if (validationErrors.oznaka || validationErrors.naziv) {
      return
    }

    const podatki = {
      oznaka: values.oznaka.trim(),
      naziv: values.naziv.trim(),
      opis: values.opis.trim(),
      razpolozljiv: values.razpolozljiv,
    }
    setIsSubmitting(true)

    try {
      if (stroj) {
        await posodobiStroj(stroj.id, podatki)
      } else {
        await ustvariStroj(podatki)
        setValues(prazneVrednosti)
      }

      onShranjeno()
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setSubmitError('Stroja ni bilo mogoče shraniti. Preverite povezavo.')
      } else if (error.status === 400) {
        const napakePolj: StrojFormErrors = {}

        for (const [kljuc, sporocila] of Object.entries(error.errors)) {
          const polje = kljuc.toLowerCase()

          if (polje === 'oznaka' || polje === 'naziv') {
            napakePolj[polje] = sporocila[0]
          }
        }

        if (napakePolj.oznaka || napakePolj.naziv) {
          setErrors(napakePolj)
        } else {
          setSubmitError(Object.values(error.errors).flat()[0] ?? error.message)
        }
      } else if (error.status === 403) {
        setSubmitError('Za urejanje strojev nimate dovoljenja.')
      } else if (error.status === 404) {
        setSubmitError('Stroj ne obstaja. Osvežite seznam.')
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
        <legend className="narocilo-legend">{stroj ? 'Uredi stroj' : 'Nov stroj'}</legend>
        <InputField
          label="Oznaka"
          name="oznaka"
          value={values.oznaka}
          error={errors.oznaka}
          onChange={event => setField('oznaka', event.target.value)}
          required
        />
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
        {stroj && (
          <SelectField
            label="Razpoložljivost"
            name="razpolozljiv"
            hint="Nerazpoložljivega stroja ni mogoče izbrati pri pripravi novega naloga."
            value={values.razpolozljiv ? 'razpolozljiv' : 'nerazpolozljiv'}
            onChange={event => setField('razpolozljiv', event.target.value === 'razpolozljiv')}
          >
            <option value="razpolozljiv">Razpoložljiv</option>
            <option value="nerazpolozljiv">Nerazpoložljiv</option>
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
        {stroj && (
          <Button variant="secondary" onClick={onPreklici} disabled={isSubmitting}>
            Prekliči
          </Button>
        )}
      </div>
    </form>
  )
}
