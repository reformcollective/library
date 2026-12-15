import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd()
let raw = ""
for await (const chunk of process.stdin) raw += chunk
const input = JSON.parse(raw)

const command = input.tool_input?.command ?? ""
const isResearch =
	input.tool_name !== "Bash" || /(?:^|[;&|(]\s*)curl\b/.test(command)
if (!isResearch || !input.session_id) process.exit(0)

const marker = path.join(
	os.tmpdir(),
	`reform-${path.basename(root)}-knowledge-reminded-${input.session_id}`,
)
const indexFile = path.join(root, "knowledge/INDEX.md")
if (fs.existsSync(marker) || !fs.existsSync(indexFile)) process.exit(0)

const entries = fs
	.readFileSync(indexFile, "utf8")
	.split("\n")
	.filter((line) => line.startsWith("- "))
if (entries.length > 0) {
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
