import { describe, expect, it } from 'vitest'
import { validirajStroj } from './strojValidation'

describe('validirajStroj', () => {
  it.each(['', '   '])('označi manjkajočo oznako (%j)', oznaka => {
    const napake = validirajStroj({ oznaka, naziv: 'Bager', opis: '', razpolozljiv: true })

    expect(napake).toEqual({ oznaka: 'Vnesite oznako stroja.' })
  })

  it.each(['', '   '])('označi manjkajoč naziv (%j)', naziv => {
    const napake = validirajStroj({ oznaka: 'BAG-02', naziv, opis: '', razpolozljiv: true })

    expect(napake).toEqual({ naziv: 'Vnesite naziv stroja.' })
  })

  it('sprejme stroj brez opisa', () => {
    const napake = validirajStroj({ oznaka: 'BAG-02', naziv: 'Bager', opis: '', razpolozljiv: true })

    expect(napake).toEqual({})
  })
})
