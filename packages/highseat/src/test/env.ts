export async function withEnv(
  values: Record<string, string>,
  run: () => Promise<void>,
): Promise<void> {
  const previous = Object.keys(values).map(name => [name, process.env[name]] as const)
  try {
    Object.assign(process.env, values)
    await run()
  } finally {
    for (const [name, value] of previous) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  }
}
