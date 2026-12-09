import { useCallback, useEffect, useState } from 'react'
import { pridobiStroje } from '../api/strojiApi'
import type { Stroj } from '../../delovni-nalogi/models/stroj'

interface StrojiState {
  stroji: Stroj[]
  loading: boolean
  error: string | null
}

export function useStroji() {
  const [state, setState] = useState<StrojiState>({
    stroji: [],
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

    pridobiStroje(controller.signal)
      .then(stroji => {
        if (!controller.signal.aborted) {
          setState({ stroji, loading: false, error: null })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({
            stroji: [],
            loading: false,
            error: 'Strojev ni bilo mogoče naložiti. Poskusite osvežiti stran.',
          })
        }
      })

    return () => controller.abort()
  }, [osvezitev])

  return { ...state, osvezi }
}
