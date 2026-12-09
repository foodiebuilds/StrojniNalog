import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { EmptyState } from '../../../components/ui/EmptyState'
import { LoadingState } from '../../../components/ui/LoadingState'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import type { Stroj } from '../../delovni-nalogi/models/stroj'
import { StrojForm } from '../components/StrojForm'
import { useStroji } from '../hooks/useStroji'
import '../../narocila/components/NarocilaSeznam.css'

export function StrojiPage() {
  const { stroji, loading, error, osvezi } = useStroji()
  const [izbran, setIzbran] = useState<Stroj | null>(null)

  function shranjeno() {
    setIzbran(null)
    osvezi()
  }

  return (
    <div>
      <h1>Stroji</h1>
      <Card>
        <StrojForm
          key={izbran?.id ?? 'nov'}
          stroj={izbran}
          onShranjeno={shranjeno}
          onPreklici={() => setIzbran(null)}
        />
      </Card>

      <h2>Seznam strojev</h2>
      {loading ? (
        <LoadingState message="Nalaganje strojev …" />
      ) : error ? (
        <div role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={osvezi}>Poskusi ponovno</Button>
        </div>
      ) : stroji.length === 0 ? (
        <EmptyState title="Ni strojev" description="Dodajte prvi stroj z obrazcem zgoraj." />
      ) : (
        <div className="narocila-table-container">
          <table className="narocila-table" aria-label="Seznam strojev">
            <thead>
              <tr>
                <th scope="col">Oznaka</th>
                <th scope="col">Naziv</th>
                <th scope="col">Opis</th>
                <th scope="col">Razpoložljivost</th>
                <th scope="col">Dejanja</th>
              </tr>
            </thead>
            <tbody>
              {stroji.map(stroj => (
                <tr key={stroj.id}>
                  <th scope="row">{stroj.oznaka}</th>
                  <td>{stroj.naziv}</td>
                  <td>{stroj.opis ?? '–'}</td>
                  <td>
                    <StatusBadge
                      label={stroj.razpolozljiv ? 'Razpoložljiv' : 'Nerazpoložljiv'}
                      tone={stroj.razpolozljiv ? 'success' : 'warning'}
                    />
                  </td>
                  <td>
                    <Button
                      variant="secondary"
                      onClick={() => setIzbran(stroj)}
                      aria-label={`Uredi stroj ${stroj.oznaka}`}
                    >
                      Uredi
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
