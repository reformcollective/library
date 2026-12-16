import { dispatcher } from "next/dist/compiled/next-devtools"
import type { Dispatcher } from "next/dist/next-devtools/dev-overlay.browser"
import { useServerInsertedHTML } from "next/navigation"
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useEffectEvent,
	useRef,
} from "react"
import { isBrowser } from "./deviceDetection"
import TypedEventEmitter from "./TypedEventEmitter"

const nextDispatcher = dispatcher as Dispatcher
const js = String.raw

let hmrMessageId = 0

const createHMRMessageId = () =>
	`${Date.now().toString(36)}-${(hmrMessageId++).toString(36)}-${Math.random().toString(36).slice(2)}`

const emitter = new TypedEventEmitter<{
	beforeRefresh: [string]
	afterRefresh: [string]
}>()

declare global {
	interface Window {
		__reformHMREmitter: typeof emitter
		__reformHMRCreateId: typeof createHMRMessageId
		__reformHMRPatched?: boolean
		__reformHMRUpdated?: boolean
	}
}

if (isBrowser) {
	window.__reformHMREmitter = emitter
	window.__reformHMRCreateId = createHMRMessageId
	const previousOnBeforeRefresh =
		nextDispatcher.onBeforeRefresh.bind(nextDispatcher)
	nextDispatcher.onBeforeRefresh = () => {
		previousOnBeforeRefresh()
		window.__reformHMRUpdated = true
		emitter.dispatchEvent("beforeRefresh", createHMRMessageId())
	}
	const previousOnRefresh = nextDispatcher.onRefresh.bind(nextDispatcher)
	nextDispatcher.onRefresh = () => {
		previousOnRefresh()
		window.__reformHMRUpdated = true
	}
}

const HMRContext = createContext(false)

// webpack sends client-success before it applies the update, so only Turbopack is filtered
const filterBuilds = Boolean(process.env.TURBOPACK)

const wsPatchScript = js`
	if (!window.__reformHMRPatched) {
		window.__reformHMRPatched = true;
		const originalWebSocket = window.WebSocket;
		window.WebSocket = function(...args) {
			const ws = new originalWebSocket(...args);
			ws.addEventListener('message', (event) => {
				try {
					// an update message can land after its own build ends; never let it carry over
					if (JSON.parse(event.data).type === 'building') window.__reformHMRUpdated = false;
				} catch(e) {}
			});
			const originalSend = ws.send.bind(ws);
			ws.send = function(data) {
				try {
					const msg = JSON.parse(data);
					// Turbopack reports every compile, so a lazy chunk built on demand also succeeds
					const changed = !${filterBuilds} || window.__reformHMRUpdated;
					if (msg.event === 'client-success' && changed) {
						window.__reformHMRUpdated = false;
						window.__reformHMREmitter.dispatchEvent('afterRefresh', window.__reformHMRCreateId());
					}
				} catch(e) {}
				return originalSend(data);
			};
			return ws;
		};
		window.WebSocket.prototype = originalWebSocket.prototype;
	}
`

export const HMRProvider =
	process.env.NODE_ENV === "development"
		? ({ children }: { children: ReactNode }) => {
				const insertedScript = useRef(false)

				useServerInsertedHTML(() => {
					if (insertedScript.current) return null
					insertedScript.current = true
					return (
						<script
							id="reform-hmr-websocket-patch"
							dangerouslySetInnerHTML={{ __html: wsPatchScript }}
						/>
					)
				})

				useEffect(() => {
					const handleBeforeUnload = () => {
						emitter.dispatchEvent("beforeRefresh", createHMRMessageId())
					}
					window.addEventListener("beforeunload", handleBeforeUnload)
					return () =>
						window.removeEventListener("beforeunload", handleBeforeUnload)
				}, [])

				return (
					<HMRContext.Provider value={true}>{children}</HMRContext.Provider>
				)
			}
		: ({ children }: { children: ReactNode }) => <>{children}</>

export const useHMR =
	process.env.NODE_ENV === "development"
		? (
				type: "beforeRefresh" | "afterRefresh",
				callback: (hash: string) => void,
			) => {
				if (!useContext(HMRContext))
					throw new Error("useHMR requires HMRProvider")
				const sendMessage = useEffectEvent(callback)

				useEffect(() => {
					const handler = (id: string) => sendMessage(id)
					emitter.addEventListener(type, handler)
					return () => emitter.removeEventListener(type, handler)
				}, [type])
			}
		: () => {}
