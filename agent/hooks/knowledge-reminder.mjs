import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd()
let raw = ""
for await (const chunk of process.stdin) raw += chunk
const input = JSON.parse(raw)

const isResearch =
	input.tool_name !== "Bash" || /\bcurl\b/.test(input.tool_input?.command ?? "")
const indexFile = path.join(root, "knowledge/INDEX.md")
const entries = fs.existsSync(indexFile)
	? fs
			.readFileSync(indexFile, "utf8")
			.split("\n")
			.filter((line) => line.startsWith("- "))
	: []
const marker = path.join(
	os.tmpdir(),
	`reform-${path.basename(root)}-knowledge-reminded-${input.session_id}`,
)

if (isResearch && entries.length > 0 && !fs.existsSync(marker)) {
	fs.writeFileSync(marker, "")
	console.log(
		JSON.stringify({
			hookSpecificOutput: {
				hookEventName: "PreToolUse",
				additionalContext: `Before researching, check knowledge/ (links are relative to it). If an entry covers this, read it and use it first:\n${entries.join("\n")}`,
			},
		}),
	)
}
