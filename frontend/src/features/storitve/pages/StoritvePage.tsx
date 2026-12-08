import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { EmptyState } from '../../../components/ui/EmptyState'
import { LoadingState } from '../../../components/ui/LoadingState'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import type { VrstaStoritve } from '../../narocila/models/vrstaStoritve'
import { StoritevForm } from '../components/StoritevForm'
import { useStoritve } from '../hooks/useStoritve'
import '../../narocila/components/NarocilaSeznam.css'

export function StoritvePage() {
  const { storitve, loading, error, osvezi } = useStoritve()
  const [izbrana, setIzbrana] = useState<VrstaStoritve | null>(null)

  function shranjeno() {
    setIzbrana(null)
    osvezi()
  }

  return (
    <div>
      <h1>Storitve</h1>
      <Card>
        <StoritevForm
          key={izbrana?.id ?? 'nova'}
          storitev={izbrana}
          onShranjeno={shranjeno}
          onPreklici={() => setIzbrana(null)}
        />
      </Card>

      <h2>Seznam storitev</h2>
      {loading ? (
        <LoadingState message="Nalaganje storitev …" />
      ) : error ? (
        <div role="alert">
          <p>{error}</p>
          <Button variant="secondary" onClick={osvezi}>Poskusi ponovno</Button>
        </div>
      ) : storitve.length === 0 ? (
        <EmptyState title="Ni storitev" description="Dodajte prvo storitev z obrazcem zgoraj." />
      ) : (
        <div className="narocila-table-container">
          <table className="narocila-table" aria-label="Seznam storitev">
            <thead>
              <tr>
                <th scope="col">Naziv</th>
                <th scope="col">Opis</th>
                <th scope="col">Stanje</th>
                <th scope="col">Dejanja</th>
              </tr>
            </thead>
            <tbody>
              {storitve.map(storitev => (
                <tr key={storitev.id}>
                  <th scope="row">{storitev.naziv}</th>
                  <td>{storitev.opis ?? '–'}</td>
                  <td>
                    <StatusBadge
                      label={storitev.aktivna ? 'Aktivna' : 'Neaktivna'}
                      tone={storitev.aktivna ? 'success' : 'neutral'}
                    />
                  </td>
                  <td>
                    <Button
                      variant="secondary"
                      onClick={() => setIzbrana(storitev)}
                      aria-label={`Uredi storitev ${storitev.naziv}`}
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
