# highseat

## 0.15.0

### Minor Changes

- Add `getEventAttributes()`, which gives a link its own event and sends exactly one event per click. Spread it on the element: `<a href={href} {...getEventAttributes("click_website", { source: "sidebar" })} />`. It takes the same name and properties as `track()`, with the same type checks. The event replaces the automatic `outbound_link_click` or `file_download`, and carries the address only if you pass it as a property such as `url`. A `track()` call in the `onClick` of a link to another site is sent on top of the automatic event, so move those calls to `getEventAttributes()`.

## 0.14.0

### Minor Changes

- Breaking: `highseat/api` follows the API's new operation names and paths. The API has no aliases for the old ones, so update every call when you upgrade.

  - Reports are `get<Report>Stats` under `/sites/{site}/stats/`: `getOverview()` is `getOverviewStats()`, `getPages()` is `getPagesStats()`, and the same for every report. `getGoalConversions()` is `getConversionsStats()`, `getRevenueByProduct()` is `getProductsStats()`, `getEventProperties()` is `getPropertiesStats()` and `getEvent()` is `getEventStats()`, whose path parameter is now `event`.
  - `listSiteOverviews()` is `listSitesStats()` at `/stats/sites`.
  - `getFunnel()` now answers the saved funnel. `getFunnelResults()` evaluates it, at `/sites/{site}/funnels/{funnelId}/results`, and `getFunnelPreview()` is `getFunnelStats()`.
  - `getInstallStatus()`, `getFilterValues()` and `getCatalog()` are `getSiteInstallStatus()`, `getSiteFilterValues()` and `getSiteCatalog()`. `dimension` and `kind` move from the path to the query.
  - A row's id parameter is named after its resource: `noteId`, `goalId`, `funnelId`, `reportId`, `shareLinkId` and `exportId` in place of `id`.
- Exports now return gzipped CSV files. Use `downloadUrl` for raw events and `importedDownloadUrl` for imported daily totals and breakdowns when available.
- `trackToolCalls()` from `highseat/mcp` records a grouped tool's `action` argument as the `action` property of `mcp_tool_call`, so a tool such as `notes_write` reports which operation each call ran. It sends the value only when it is a snake_case name, and still sends none of the tool's other arguments.

## 0.13.0

### Minor Changes

- `getEventProperties` pages through every value of one property. With `key`, pass `limit` (1–500, default 50) and the previous page's `nextCursor` as `cursor`, or let `api.paginate.getEventProperties()` walk the pages. Each page answers the property once, with `count` covering all its values and one page of `values` by count, largest first. A key with thousands of values, such as the `url` of every clicked link, now reads in full rather than its top 50.

  ```ts
  for await (const property of api.paginate.getEventProperties({
    site: "example.com",
    name: "click_website",
    key: "url",
    limit: 500,
  })) {
    for (const { value, count } of property.values) console.log(value, count)
  }
  ```

  A call with `key` and no `limit` answers the first 50 values, as it did before, now with a `nextCursor` to the rest. Without `key`, the answer is unchanged: every key on one page, each with its 50 most common values. `getReportResults` pages a saved list by property the same way, 50 values a page by default.

  Every list in the API now pages the same way:

  - `listSites` and `listSiteOverviews` take `limit` (1–500, default 500) and `cursor`, in the same order as before. A cursor resumes after the place its last site had, so a site moved in the dashboard during a walk is the only one it can skip or repeat. `api.paginate.listSites()` and `api.paginate.listSiteOverviews()` walk them. An overview counts visitors only for the sites on its page.
  - `getFunnel` and `getFunnelPreview` page a breakdown by `cursor`, largest first step first. `limit` is now the page size, 1–500 with the same default of 10, where it used to cap the rows at 50. `api.paginate.getFunnel()` and `api.paginate.getFunnelPreview()` walk them.
  - `cursor` takes up to 8192 characters on every list, `listNotes` included.

## 0.12.0

### Minor Changes

- `inject()` and `<Highseat />` take `allowParams`, the query params each event's URL and referrer may keep. The others are dropped, and so is the hash, before a `beforeSend` hook sees the event, page views from client-side navigation included. With `allowParams: ["page"]`, a page view of `/links?search=jane%40acme.com&page=2#top` is sent as `/links?page=2`. Campaign tags and ad click ids (`utm_*`, `ref`, `source`, `gclid` and the like) always stay. Without the option, URLs go out unchanged.
- Add `highseat/testing`, an in-memory tracker for your own tests. `createTestTracker()` fits wherever a `Tracker` from `highseat/server` is expected, records each `track()` call with its name, its properties as passed and its options, and makes no request. Read them back with `events` or `getEvents(name)`, and clear them between tests with `reset()`. Tests no longer need to fake `fetch` or parse Highseat's request format to check an event. The tracker is typed by `Register`, so in strict mode a misspelt event name fails to compile in a test too.
- `createTracker()` from `highseat/server` never throws, so a bad setting can no longer stop a server from starting. A site id or secret that cannot be right, such as a secret without its `hs_secret_` prefix, an unknown `clientIp` preset or an `upstream` that is not a URL, now turns the tracker off and reaches `onError` once as a `TrackError` of the new type `"invalid"`. It used to throw from `createTracker()`.

  Two new options: `enabled: false` turns the tracker off without reading `HIGHSEAT_SITE` or `HIGHSEAT_SECRET`, and `dryRun` logs each event instead of sending it, through `console.info` or a function you pass. A dry run needs no credentials, which covers a development server.

  ```ts
  const isProduction = process.env.NODE_ENV === "production"

  const tracker = createTracker({
    enabled: isProduction,
    dryRun: !isProduction && (event => logger.debug("highseat event", event)),
  })
  ```

## 0.11.0

### Minor Changes

- File downloads are opt-in. `inject()` and `<Highseat />` record `file_download` only with `downloads: true`, because each download counts toward the plan's events. `downloads: false` is no longer needed and changes nothing. Outbound link clicks stay on by default.

## 0.10.0

### Minor Changes

- `highseat/api` calls each operation by name: `api.getOverview({ site, period })` and `api.createNote({ site, body })`, typed from the API's OpenAPI document. `api.paginate.getPages({ site })` walks every cursor page as an async iterator, and `.toArray()` collects them. A `429` with a `Retry-After` of 5 seconds or less is retried once, and so is `TOO_MANY_CONCURRENT_REQUESTS`. A `POST` without an `idempotencyKey` gets a generated one, so its retry writes once. An operation with an optional body, such as `PATCH /sites/{site}/notes/{id}`, now accepts it.

## 0.9.0

### Minor Changes

- Add `GET /sites/overview` to the typed API client: every site's recent traffic in one call.

## 0.8.0

### Minor Changes

- Add `highseat/api`, a typed client of the Highseat API. Paths, parameters and answers come from the API's OpenAPI document, and it takes an API key or an OAuth access token.

## 0.7.0

### Minor Changes

- `highseat/proxy` and `highseat/server` accept only a site secret that starts `hs_secret_`. A secret minted under the older `hs_proxy_` or `ana_proxy_` prefix now throws when the handler is created: rotate it in the site's Installation settings and set the new one in `HIGHSEAT_SECRET`. The `SCRIPT_URL` export is removed. `inject()` still loads the tracker from Highseat's CDN when you pass no `src`.
- `highseat/react` and `highseat/next` export `<Embed />`, which shows a share link or a widget on your page. It sizes its frame to the embed without a script tag, sets the colour scheme that matches the theme, and renders the credit link in the server's HTML. Pass `credit={false}` to remove the link.

## 0.6.0

### Minor Changes

- `highseat/server` knows `mcp_tool_call`, the event that records one call to a tool on your MCP server, so strict mode accepts it with no `Register` entry. Its properties are typed: `tool`, `client`, `client_source` (`client_info`, `user_agent` or `none`), `status`, `duration_ms` in whole milliseconds, and optionally `server`, `client_version` and `results`. Pass `duration_ms` and `results` as numbers. The browser's `track()` does not offer the name, because Highseat accepts it only from a server holding the site secret. A `Register` entry for `mcp_tool_call` still replaces the built-in one, so an existing declaration keeps compiling until you delete it.
- Add `highseat/mcp`, which records the tool calls AI assistants make to your MCP server built with the MCP TypeScript SDK v2. Call `trackToolCalls(server)` once, before registering any tool, and every call sends one `mcp_tool_call` event: the tool, the client (declared in `clientInfo`, else the User-Agent's product name), the status, the duration and, for a read-only tool returning a list, how many items it returned. The tool's arguments, the caller's IP and its user agent are never sent. `mcpLink(url, context)` tags a link a tool returns with `utm_source` and `utm_medium=mcp`, so the visit it brings reads as that assistant in the AI channel. `@modelcontextprotocol/server` is an optional peer dependency.

## 0.5.0

### Minor Changes

- Add `highseat/server`, which records events from your own backend: a server action, a route handler, a webhook handler or a job. `track(name, properties, options)` takes the same names and properties as the browser's `track()`, typed by the same `Register`, and reads the visitor's IP, user agent and hostname from the `request` or `headers` you pass, or takes `ip`, `userAgent` and `userId` directly. Credentials come from `HIGHSEAT_SITE` and `HIGHSEAT_SECRET`, or from `createTracker({ site, secret })`. Events are batched, retried with backoff on `429` and `5xx` (honoring `Retry-After`), and each carries an id, so a retry is stored once. `track()` never throws: failures go to `onError`, including events Highseat accepted but did not store. Pass `waitUntil` in a serverless function so the send outlives the response, and call `flush()` or `close({ timeout })` before a process exits.

## 0.4.0

### Minor Changes

- Add a `beforeSend` hook that changes or drops each event in the browser before the tracker sends it, page views from client-side navigation included. Return the event with a changed URL, referrer or properties, or `null` to drop it. Set it with `useBeforeSend()` from `highseat/next` or `highseat/react`, the `beforeSend` prop of `<Highseat />` in `highseat/react`, `inject({ beforeSend })` or `setBeforeSend()`. A hook that throws drops the event.

## 0.3.1

### Patch Changes

- `withHighseat()` now writes the build's `HIGHSEAT_PATH` into the app's code, so `<Highseat />` in the App Router loads the tracker from the path the build rewrote. A server started without `HIGHSEAT_PATH`, such as the runtime stage of a Docker image that took the path as a build argument, used to load the tracker from Highseat's host instead. Set `HIGHSEAT_PATH` for the build. The running server needs only `HIGHSEAT_SECRET`.

## 0.3.0

### Minor Changes

- Add a `debug` option to `<Highseat />` and `inject()`. When it is on, every `track()` and `identify()` call is logged to the console, with whether it went to the tracker or waits in the queue for it, and the page warns once when it has no tracker script or the script failed to load. It is on by default when `process.env.NODE_ENV` is `development`, so a production build logs nothing. Pass `debug={false}` to turn it off.

### Patch Changes

- `<Highseat />` from `highseat/next` crashed `next build` in 0.2.0 with `useEffect is not a function`; it renders again, and `useIdentify` is safe to import from `highseat/next`.

## 0.2.0

### Minor Changes

- Identify the signed-in user without writing your own component. `<Highseat />` from `highseat/react` and `highseat/next` takes a `userId` prop, and `useIdentify(userId)` from either entry point does the same from any client component, such as one that reads a `useSession()` hook. Pass your own user id while signed in, `null` once signed out, and `undefined` while the session loads. The package calls `identify()` once per new value, also under React Strict Mode. A sign-out or an expired session turns the value into `null`, which clears the id. The README shows the value for Better Auth, Auth.js and Clerk, each of which marks a loading session its own way. The value is your own user id, never an email or other personal data.

## 0.1.0

### Minor Changes

- First stable release. `npm install highseat` now installs the working package instead of the empty `0.0.2` placeholder.

  - `track()`, `identify()` and `getAttributionId()` from `highseat` talk to the hosted tracker and queue calls made before it loads. `track()` is typed: built-in events such as `file_download` check their properties, and a site declares its own events, and an optional strict mode, through the `Register` interface.
  - `<Highseat />` from `highseat/react` and `highseat/next`, and `inject()` from `highseat`, load the tracker from Highseat or from the site's proxy path.
  - `createProxy()` from `highseat/proxy` is a first-party proxy for any runtime with `fetch`. On the site's proxy path, a `GET` serves the tracker and a `POST` forwards its events, with the site secret and the visitor's IP read from the host you name in `clientIp` (`"vercel"`, `"cloudflare"`, `"netlify"`, `"nginx"` or a function). The path and the secret default to the `HIGHSEAT_PATH` and `HIGHSEAT_SECRET` environment variables. The proxy is optional: without a path or a secret it warns once, then passes every request to its `fallback`, or answers the proxy path with a `503` naming the missing variable.
  - `withHighseat()` from `highseat/next` rewrites the proxy path to your route handler, so a Next.js app keeps one route file whatever the path is. Without `HIGHSEAT_PATH` it warns once and leaves the rewrite out.

  Every entry point resolves through `import` and `require`, and the package requires Node 20.19 or 22.12 and later. Until 1.0, a breaking change ships as a minor version, which a `^0.1.0` range does not install.

### Patch Changes

- The README covers TanStack Start: the proxy in a custom server entry, the Vite `define` that gives the browser `HIGHSEAT_PATH`, and the route an app takes when it needs the server entry's options.

## 0.1.0-alpha.2

### Patch Changes

- The proxy is optional, and a missing variable no longer stops a build or a server. `withHighseat()` never throws: without `HIGHSEAT_PATH` it warns once and leaves the rewrite out, so `next typegen`, `next dev` and `next build` all run, and `<Highseat />` loads the tracker from Highseat's host. `createProxy()` no longer throws at creation without a path or a secret: with a `fallback` it passes every request through, and without one it answers the proxy path with a `503` whose JSON `error` names the missing variable. Both warn once. A secret with no known prefix still throws. A request on any other path now gets a `404` with a JSON `error`, so `curl -i` tells it apart from Highseat's own answer.

  `getAttributionId()` finds a tracker script whose site id is a UUID, as older sites have, when the script loads from a proxy path or from Highseat's host. It used to resolve `undefined` at once on such a page.

  The hosted tracker, which every version loads, now counts a 404 once per page path. A not-found page's `track("404")` queued before the tracker loads no longer adds a second `404` to the tracker's own, so remove any workaround that skips the call on a hard 404 landing. Each `404` is now sent at once.

## 0.1.0-alpha.1

### Minor Changes

- `createProxy()` from `highseat/proxy` is a working first-party proxy for any runtime with `fetch`. On the site's proxy path, a `GET` serves the tracker and a `POST` forwards its events, with the site secret and the visitor's IP read from the host you name in `clientIp` (`"vercel"`, `"cloudflare"`, `"netlify"`, `"nginx"` or a function). The path and the secret default to the `HIGHSEAT_PATH` and `HIGHSEAT_SECRET` environment variables, so rotating either is an environment change and a redeploy. A path written without its leading slash works, and a secret minted under the older `hs_proxy_` or `ana_proxy_` prefix keeps working. `clientIp` is now required, and the handler warns once when the header it names is empty.

  `withHighseat()` from `highseat/next` rewrites the proxy path to your route handler, so a Next.js app keeps one route file whatever the path is. Without `HIGHSEAT_PATH`, `next build` fails and `next dev` warns and runs without the proxy. Every entry point now resolves through `require` as well as `import`, which `next.config.ts` needs. The package now requires Node 20.19 or 22.12 and later, the versions that `require` an ES module without a flag.
- `track()`, `identify()` and `getAttributionId()` now talk to the hosted tracker, queueing calls made before it loads. `track()` is typed: built-in events such as `file_download` check their properties, and a site declares its own events, and an optional strict mode, through the `Register` interface. `<Highseat />` from `highseat/react` and `highseat/next`, and `inject()` from `highseat`, load the tracker from Highseat or the site's proxy path.

## 0.1.0-alpha.0

### Minor Changes

- First alpha: the `highseat`, `highseat/react`, `highseat/next` and `highseat/proxy` entry points, with placeholder functions. Use the script tag until a stable version ships.
