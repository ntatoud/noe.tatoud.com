export type Tool = {
  name: string
  description: string
  inputSchema: object
  annotations?: { readOnlyHint?: boolean; consequentialHint?: boolean }
  execute: (input: Record<string, unknown>) => Promise<string>
}

type ModelContext = { registerTool: (tool: Tool) => Promise<void> }

// WebMCP: an agent in the browser of a visitor does what the visitor does, by name instead of by hand.
export const modelContext = (
  document as Document & { modelContext?: ModelContext }
).modelContext
