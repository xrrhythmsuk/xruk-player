import { createApp, defineComponent, Directive, h, ref, watchEffect } from "vue";
import "./bootstrap.scss";
import "./bootstrap";
import "./app.scss";
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import Overview from "./ui/overview.vue"
import { unregisterDevelopmentServiceWorkers } from "./services/service-worker"
import { loadAudioFiles } from "./services/player"
import { library } from '@fortawesome/fontawesome-svg-core'
import {
	faBars,
	faCaretDown,
	faCheck,
	faClock,
	faCode,
	faCog,
	faCopy,
	faComment,
	faDownload,
	faEraser,
	faExclamationCircle,
	faInfoCircle,
	faFileExport,
	faFileImport,
	faFileAudio,
	faGripVertical,
	faHandPointRight,
	faHeadphones,
	faLink,
	faMobileAlt,
	faMusic,
	faPause,
	faPen,
	faPencilAlt,
	faPlay,
	faPlayCircle,
	faPlus,
	faQuestionCircle,
	faRepeat,
	faShareFromSquare,
	faSlidersH,
	faStar,
	faStop,
	faTrash,
	faVolumeMute,
	faWindowClose
} from '@fortawesome/free-solid-svg-icons'
import Vue3TouchEvents, { Vue3TouchEventsOptions } from "vue3-touch-events"
import { ensurePersistentStorage, reactiveLocalStorage } from "./services/localStorage"
import { reactiveLocationHash } from "./services/router"
import { theme } from "./services/bootstrap";
import { startAnalytics, trackException, trackLog } from "./services/analytics"

unregisterDevelopmentServiceWorkers()

library.add(faBars,
	faCaretDown,
	faCheck,
	faClock,
	faCode,
	faCog,
	faCopy,
	faComment,
	faDownload,
	faEraser,
	faExclamationCircle,
	faInfoCircle,
	faFileExport,
	faFileImport,
	faFileAudio,
	faGripVertical,
	faHandPointRight,
	faHeadphones,
	faLink,
	faMobileAlt,
	faMusic,
	faPause,
	faPen,
	faPencilAlt,
	faPlay,
	faPlayCircle,
	faPlus,
	faQuestionCircle,
	faRepeat,
	faShareFromSquare,
	faSlidersH,
	faStar,
	faStop,
	faTrash,
	faVolumeMute,
	faWindowClose)

const Root = defineComponent({
	setup() {
		const persisted = ref(false)

		return () => h(Overview, {
			storage: reactiveLocalStorage,
			path: reactiveLocationHash.value,
			'onUpdate:path': (path) => {
				reactiveLocationHash.value = path
			},
			'onUpdate:route': (route) => {
				if (!persisted.value && route.tab === "compose") {
					persisted.value = true
					ensurePersistentStorage()
					trackLog('info', 'persistent storage requested', { storage: 'browser' })
				}
			}
		})
	}
})

async function bootstrap(): Promise<void> {
	try {
		await loadAudioFiles();

		const app = createApp(Root, { config: { performance: true } })

		app.config.errorHandler = (error) => {
			trackException(error)
			trackLog('error', 'vue error boundary reached', { source: 'vue_error_handler' })
		}

		app
			.use<Vue3TouchEventsOptions>(Vue3TouchEvents, {})
			.component('fa', FontAwesomeIcon)
			.mount('#app')

		trackLog('info', 'application mounted', { app_component: 'root' })
		startAnalytics()
	}
	catch (e) {
		console.error("Error during app initialization:", e);
	}
	finally {
		document.getElementById('loading')?.remove();
	}
}

void bootstrap();

declare module "vue" {
	export interface GlobalDirectives {
		vTouch: Directive;
	}
}

watchEffect(() => {
	document.documentElement.setAttribute("data-bs-theme", theme.value);
});
