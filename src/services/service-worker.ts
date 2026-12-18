export function unregisterDevelopmentServiceWorkers(): void {
	if (!import.meta.env.DEV || !("serviceWorker" in navigator))
		return;

	void navigator.serviceWorker.getRegistrations().then((registrations) => {
		return Promise.all(registrations.map((registration) => registration.unregister()));
	});
}
