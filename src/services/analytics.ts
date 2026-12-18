import type { LogAttributes, PostHog } from "posthog-js"

const posthogToken = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN
const posthogHost = import.meta.env.VITE_POSTHOG_HOST

export const analyticsEnabled = Boolean(posthogToken && posthogHost)

if (import.meta.env.DEV) {
	if (!posthogToken) {
		throw new Error('VITE_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_PROJECT_TOKEN is configured')
	}

	if (!posthogHost) {
		throw new Error('VITE_POSTHOG_HOST variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once VITE_POSTHOG_HOST is configured')
	}
}

type AnalyticsCall =
	| { type: "capture"; event: string; properties?: Record<string, unknown> }
	| { type: "pageview"; routeName: string; properties?: Record<string, unknown> }
	| { type: "exception"; error: unknown }
	| { type: "log"; level: "info" | "error"; message: string; properties?: LogAttributes };

const MAX_QUEUE_LENGTH = 50;
const queue: Array<AnalyticsCall> = [];
let posthog: PostHog | null = null;
let loading = false;
let loadScheduled = false;

function execute(client: PostHog, call: AnalyticsCall): void {
	switch (call.type) {
		case "capture":
			client.capture(call.event, call.properties);
			break;
		case "pageview":
			client.capture("$pageview", { route: call.routeName, ...call.properties });
			break;
		case "exception":
			client.captureException(call.error);
			break;
		case "log":
			if (call.level === "error")
				client.logger.error(call.message, call.properties);
			else
				client.logger.info(call.message, call.properties);
			break;
	}
}

function flushQueue(): void {
	if (!posthog)
		return;

	const pending = queue.splice(0);
	for (const call of pending) {
		execute(posthog, call);
	}
}

function enqueue(call: AnalyticsCall): void {
	if (!analyticsEnabled)
		return;

	if (posthog) {
		execute(posthog, call);
		return;
	}

	if (queue.length >= MAX_QUEUE_LENGTH)
		queue.shift();
	queue.push(call);
}

function loadAnalytics(): void {
	if (!analyticsEnabled || posthog || loading)
		return;

	if (typeof navigator !== "undefined" && navigator.onLine === false)
		return;

	loading = true;
	void import("posthog-js").then((module) => {
		const client = module.default;
		client.init(posthogToken!, {
			api_host: posthogHost,
			autocapture: true,
			// The app uses a custom hash-based router, so pageviews are captured explicitly
			// via {@link trackPageview} instead of relying on the History API.
			capture_pageview: false,
			capture_exceptions: {
				capture_unhandled_errors: true,
				capture_unhandled_rejections: true,
				capture_console_errors: false
			},
			logs: {
				serviceName: 'ror-player-web',
				environment: import.meta.env.MODE
			}
		});
		posthog = client;
		flushQueue();
	}).catch((error) => {
		// eslint-disable-next-line no-console
		console.error("Error loading analytics", error);
	}).finally(() => {
		loading = false;
	});
}

export function startAnalytics(): void {
	if (!analyticsEnabled || posthog || loading || loadScheduled)
		return;

	loadScheduled = true;
	const load = () => {
		loadScheduled = false;
		loadAnalytics();
	};

	if (typeof window.requestIdleCallback === "function")
		window.requestIdleCallback(load, { timeout: 3000 });
	else
		window.setTimeout(load, 1000);
}

if (analyticsEnabled && typeof window !== "undefined") {
	window.addEventListener("online", () => {
		loadAnalytics();
	});
}

/**
 * Captures a custom analytics event. No-op when analytics is not configured.
 */
export function track(event: string, properties?: Record<string, unknown>): void {
	enqueue({ type: "capture", event, properties });
}

/**
 * Captures a pageview for a route change. No-op when analytics is not configured.
 */
export function trackPageview(routeName: string, properties?: Record<string, unknown>): void {
	enqueue({ type: "pageview", routeName, properties });
}

/**
 * Captures an error. No-op when analytics is not configured.
 */
export function trackException(error: unknown): void {
	enqueue({ type: "exception", error });
}

/**
 * Logs a message to PostHog logs. No-op when analytics is not configured.
 */
export function trackLog(level: "info" | "error", message: string, properties?: LogAttributes): void {
	enqueue({ type: "log", level, message, properties });
}
