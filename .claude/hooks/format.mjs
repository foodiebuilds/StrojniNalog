// Po urejanju datoteke zažene ESLint --fix (frontend) ali dotnet format whitespace (C#).
// Če ostane napaka, jo izpiše na stderr in konča s kodo 2, da jo Claude Code pokaže agentu.
import { execSync } from 'node:child_process'
import path from 'node:path'

let vhod = ''
for await (const kos of process.stdin) vhod += kos

const datoteka = JSON.parse(vhod).tool_input?.file_path
if (!datoteka) process.exit(0)

const koren = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const relativno = path.relative(koren, datoteka).replaceAll('\\', '/')

try {
  if (/^frontend\/src\/.*\.tsx?$/.test(relativno)) {
    execSync(`npx eslint --fix "${relativno.slice('frontend/'.length)}"`, { cwd: path.join(koren, 'frontend'), stdio: 'pipe' })
  } else if (relativno.endsWith('.cs')) {
    execSync(`dotnet format whitespace . --folder --include "${relativno}"`, { cwd: koren, stdio: 'pipe' })
  }
} catch (napaka) {
  console.error(`${napaka.stdout ?? ''}${napaka.stderr ?? ''}`)
  process.exit(2)
}
