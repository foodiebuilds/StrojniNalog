import { readFile } from 'node:fs/promises'
import { McpServer } from '@modelcontextprotocol/server'
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio'
import { z } from 'zod'

const apiUrl = process.env.STROJNINALOG_API_URL ?? 'http://localhost:5176'
const keycloakUrl = process.env.KEYCLOAK_URL ?? 'http://localhost:8080'
const clientId = process.env.MCP_CLIENT_ID ?? 'strojninalog-mcp'
const clientSecret = process.env.MCP_CLIENT_SECRET

async function pridobiZeton() {
  if (!clientSecret || clientSecret.startsWith('${')) {
    throw new Error('Okoljska spremenljivka MCP_CLIENT_SECRET ni nastavljena.')
  }
  const odgovor = await fetch(`${keycloakUrl}/realms/strojninalog/protocol/openid-connect/token`, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
  })
  if (!odgovor.ok) {
    throw new Error(`Prijava v Keycloak ni uspela (HTTP ${odgovor.status}).`)
  }
  const { access_token } = (await odgovor.json()) as { access_token: string }
  return access_token
}

async function klici(metoda: string, pot: string, telo?: unknown) {
  const odgovor = await fetch(apiUrl + pot, {
    method: metoda,
    headers: { Authorization: `Bearer ${await pridobiZeton()}`, 'Content-Type': 'application/json' },
    body: telo === undefined ? undefined : JSON.stringify(telo),
  })
  const besedilo = await odgovor.text()
  return {
    content: [{ type: 'text' as const, text: `HTTP ${odgovor.status}${besedilo ? `\n${besedilo}` : ''}` }],
    isError: !odgovor.ok,
  }
}

const oznaka = z.string().trim().min(1, 'Vnesite oznako stroja.').describe('Enolična oznaka stroja, npr. BAG-01.')
const naziv = z.string().trim().min(1, 'Vnesite naziv stroja.').describe('Naziv stroja, npr. Bager.')
const opis = z.string().optional().describe('Neobvezen opis stroja.')

const server = new McpServer({ name: 'strojninalog', version: '1.0.0' })

server.registerTool(
  'seznam_strojev',
  {
    description: 'Vrne stroje (id, oznaka, naziv, opis, razpolozljiv). Z samoRazpolozljivi = true vrne samo stroje, ki jih je mogoče dodeliti novemu nalogu.',
    inputSchema: z.object({ samoRazpolozljivi: z.boolean().optional().describe('Samo razpoložljivi stroji.') }),
  },
  async ({ samoRazpolozljivi }) => klici('GET', samoRazpolozljivi ? '/api/stroji/razpolozljivi' : '/api/stroji'),
)

server.registerTool(
  'ustvari_stroj',
  {
    description: 'Ustvari nov stroj. Nov stroj je razpoložljiv. Oznaka mora biti enolična.',
    inputSchema: z.object({ oznaka, naziv, opis }),
  },
  async vhod => klici('POST', '/api/stroji', vhod),
)

server.registerTool(
  'posodobi_stroj',
  {
    description: 'Posodobi stroj in vsa njegova polja. Za označitev nedostopnosti nastavi razpolozljiv = false. Polja, ki jih ne spreminjaš, najprej preberi s seznam_strojev, ker opis brez vrednosti izbriše obstoječi opis.',
    inputSchema: z.object({
      id: z.number().int().positive().describe('Id stroja iz seznam_strojev.'),
      oznaka,
      naziv,
      opis,
      razpolozljiv: z.boolean().describe('false = stroja ni mogoče dodeliti novemu nalogu.'),
    }),
  },
  async ({ id, ...telo }) => klici('PUT', `/api/stroji/${id}`, telo),
)

server.registerResource(
  'podatkovni-model',
  'strojninalog://podatkovni-model',
  { description: 'Podatkovni model aplikacije StrojniNalog (entitete, polja, povezave).', mimeType: 'text/markdown' },
  async uri => ({
    contents: [{ uri: uri.href, text: await readFile(new URL('../../docs/03-podatkovni-model.md', import.meta.url), 'utf8') }],
  }),
)

await server.connect(new StdioServerTransport())
