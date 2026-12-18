<script lang="ts" setup>
	import { ref } from "vue";
	import { useRegisterSW } from "virtual:pwa-register/vue";
	import config from "../config";
	import { T, useI18n } from "../services/i18n";

	const i18n = useI18n();

	const show = ref(false);

	const { updateServiceWorker } = useRegisterSW({
		immediate: true,
		onNeedRefresh() {
			show.value = true;
		},
		onRegisterError(error: Error) {
			// eslint-disable-next-line no-console
			console.error("Error registering service worker", error.stack || error);
		}
	});

	const handleRefresh = () => {
		void updateServiceWorker(true);
	};
</script>

<template>
	<div class="bb-update" :class="{ show }">
		<div class="alert alert-warning alert-dismissible fade" :class="{ show }" role="alert">
			{{i18n.t("update.new-version", { appName: config.appName })}}<br />
			<T k="update.refresh">
				<template #refresh>
					<a href="javascript:" draggable="false" @click.prevent="handleRefresh">{{i18n.t("update.refresh-refresh")}}</a>
				</template>
			</T>
			<button type="button" class="btn-close" :aria-label="i18n.t('general.dialog-close')" @click="show = false" data-ph-capture-attribute-action="close"></button>
		</div>
	</div>
</template>

<style lang="scss">
	.bb-update {
		position: fixed;
		bottom: 20px;
		right: 30px;
		z-index: 1;

		&:not(.show) {
			pointer-events: none;
		}
	}
</style>