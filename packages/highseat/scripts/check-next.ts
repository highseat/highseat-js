import { spawn, spawnSync, type SpawnSyncOptions } from "node:child_process"
import { renameSync, rmSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

/**
 * Build the packed fixture with both Next.js bundlers to exercise the server and client
 * boundary. Supply the proxy path only at build time and check that request-time rendering
 * retains it. The embed credit must appear in the initial HTML.
 */

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(PACKAGE_ROOT, "dist")
const FIXTURE = path.join(PACKAGE_ROOT, "fixtures/next-app")
const PROXY_PATH = "/3f9a0c1e2b"
const PORT = "6390"

function run(command: string, args: string[], options: SpawnSyncOptions): string {
  const result = spawnSync(command, args, { encoding: "utf8", stdio: "pipe", ...options })
  const output = `${result.stdout?.toString() ?? ""}${result.stderr?.toString() ?? ""}`

  if (result.status !== 0) {
    console.error(output)
    process.exit(result.status ?? 1)
  }
  return output
}

async function fetchWithoutPath(...pathnames: string[]): Promise<string[]> {
  // The server gets its own process group, so killing the group stops Next.js as well as Bun.
  const server = spawn("env", ["-u", "HIGHSEAT_PATH", "bun", "run", "start", "--port", PORT], {
    cwd: FIXTURE,
    detached: true,
    stdio: "ignore",
  })

  try {
    for (let attempt = 0; attempt < 60; attempt++) {
      try {
        return await Promise.all(
          pathnames.map(async pathname => {
            const response = await fetch(`http://localhost:${PORT}${pathname}`)
            return response.text()
          }),
        )
      } catch {
        await new Promise(resolve => setTimeout(resolve, 500))
      }
    }
    throw new Error("next start never answered")
  } finally {
    if (server.pid) process.kill(-server.pid)
  }
}

const tarball = run("npm", ["pack", "--silent", "--pack-destination", FIXTURE], { cwd: DIST })
renameSync(path.join(FIXTURE, tarball.trim()), path.join(FIXTURE, "highseat.tgz"))

// Packs share a version. Clear the pinned hash and force Bun to install the new tarball.
rmSync(path.join(FIXTURE, "bun.lock"), { force: true })
run("bun", ["install", "--force"], { cwd: FIXTURE })

for (const bundler of ["--turbopack", "--webpack"]) {
  // Webpack caches by version, which stays the same across builds of the fixture.
  rmSync(path.join(FIXTURE, ".next"), { force: true, recursive: true })

  // The fixture's `.env.production` sets the site id. The proxy path is set for the build alone.
  console.log(
    run("env", [`HIGHSEAT_PATH=${PROXY_PATH}`, "bun", "run", "build", bundler], { cwd: FIXTURE }),
  )

  // The RSC payload in the HTML escapes its quotes, so the props are matched loosely.
  const [dynamicHtml, embedHtml] = await fetchWithoutPath("/dynamic", "/embed")
  const props = dynamicHtml?.match(/site_request_time[^}]*/)?.[0]

  if (!props?.includes(PROXY_PATH)) {
    console.error(`check-next: ${bundler} rendered no proxy src at request time: ${props}`)
    process.exit(1)
  }

  // The credit link is the backlink, so it must reach a crawler that runs no JavaScript.
  if (!embedHtml?.includes('href="https://highseat.com/?ref=embed"')) {
    console.error(`check-next: ${bundler} left the embed credit link out of the server HTML`)
    process.exit(1)
  }
}
