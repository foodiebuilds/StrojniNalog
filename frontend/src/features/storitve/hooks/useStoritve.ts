import { useCallback, useEffect, useState } from 'react'
import { pridobiStoritve } from '../api/storitveApi'
import type { VrstaStoritve } from '../../narocila/models/vrstaStoritve'

interface StoritveState {
  storitve: VrstaStoritve[]
  loading: boolean
  error: string | null
}

export function useStoritve() {
  const [state, setState] = useState<StoritveState>({
    storitve: [],
    loading: true,
    error: null,
  })
  const [osvezitev, setOsvezitev] = useState(0)

  const osvezi = useCallback(() => {
    setState(previous => ({ ...previous, loading: true, error: null }))
    setOsvezitev(vrednost => vrednost + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    pridobiStoritve(controller.signal)
      .then(storitve => {
        if (!controller.signal.aborted) {
          setState({ storitve, loading: false, error: null })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({
            storitve: [],
            loading: false,
            error: 'Storitev ni bilo mogoče naložiti. Poskusite osvežiti stran.',
          })
        }
      })

    return () => controller.abort()
  }, [osvezitev])

  return { ...state, osvezi }
}
