import { describe, expect, it } from 'vitest'
import { validirajStoritev } from './storitevValidation'

describe('validirajStoritev', () => {
  it.each(['', '   '])('označi manjkajoč naziv (%j)', naziv => {
    const napake = validirajStoritev({ naziv, opis: '', aktivna: true })

    expect(napake).toEqual({ naziv: 'Vnesite naziv storitve.' })
  })

  it('sprejme storitev brez opisa', () => {
    const napake = validirajStoritev({ naziv: 'Izkop', opis: '', aktivna: true })

    expect(napake).toEqual({})
  })
})
