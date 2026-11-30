<script lang="ts">
	/**
	 * Renders a collapsible card, styled like the pattern list, that lists the songs in the current state and allows to
	 * create, rename, copy and delete songs.
	 * Clicking the header expands or collapses the list; clicking a song selects it. Both emit `navigate` so the
	 * parent can navigate to the root /compose route.
	 */
	export default {};
</script>

<script setup lang="ts">
	import { ref } from "vue";
	import { useI18n } from '../../services/i18n';
	import { injectStateRequired } from '../../services/state';
	import { updateSong } from '../../state/song';
	import { createSong, getSongName, removeSong } from '../../state/state';
	import { clone } from '../../utils';
	import { showConfirm, showPrompt } from '../utils/alert';
	import vTooltip from "../utils/tooltip";
	import { track } from '../../services/analytics';
	import Collapse from '../utils/collapse.vue';

	const props = defineProps<{
		songIdx: number;
	}>();

	const emit = defineEmits<{
		"update:songIdx": [songIdx: number];
		"navigate": [];
	}>();

	const i18n = useI18n();

	const state = injectStateRequired();

	const isOpen = ref(true);

	const handleToggle = () => {
		isOpen.value = !isOpen.value;
		emit("navigate");
	};

	const handleSelectSong = (newSongIdx: number) => {
		if(props.songIdx != newSongIdx)
			emit("update:songIdx", newSongIdx);

		emit("navigate");
	};

	const handleCreateSong = () => {
		stop();

		const idx = createSong(state.value, undefined, undefined, true);
		handleSelectSong(idx);
		track('composition_song_created');
	};

	const handleRenameSong = async (songIdx: number) => {
		const song = state.value.songs[songIdx];
		const newName = await showPrompt({
			title: () => i18n.t("song-picker.rename-title"),
			initialValue: song.name,
			okLabel: () => i18n.t("song-picker.rename-ok")
		});
		if(newName) {
			updateSong(song, { name: newName });
		}
	};

	const handleCopySong = async (songIdx: number) => {
		const copy = clone(state.value.songs[songIdx]);
		copy.name = copy.name ? i18n.t("song-picker.copy-of-song-name", { name: copy.name }) : i18n.t("song-picker.copy-song-name");
		const newIdx = createSong(state.value, copy, songIdx + 1);
		if (props.songIdx == songIdx) {
			handleSelectSong(newIdx);
		}
		track('composition_song_created');
	};

	const handleRemoveSong = async (songIdx: number) => {
		if(await showConfirm({
			title: () => i18n.t("song-picker.remove-title"),
			message: () => i18n.t("song-picker.remove-message", { name: getSongName(state.value, songIdx) }),
			variant: "danger",
			okLabel: () => i18n.t("song-picker.remove-ok")
		})) {
			removeSong(state.value, songIdx);
			track('composition_song_deleted');
		}
	};
</script>

<template>
	<div class="card bb-song-picker">
		<div class="card-header">
			<div class="d-grid">
				<button type="button" class="btn btn-link" :class="{'is-open': isOpen}" @click="handleToggle()">
					<fa icon="music"/>
					{{i18n.t("song-picker.title")}}
					<fa icon="caret-down"/>
				</button>
			</div>
		</div>
		<Collapse :show="isOpen" :height="state.songs.length * 40 + 56">
			<div class="card-body">
				<div v-for="(thisSong, idx) in state.songs" :key="idx" class="song-item"
					:class="{ active: idx == songIdx }">
					<a href="javascript:" class="song-name flex-grow-1" @click="handleSelectSong(idx)" draggable="false"
						data-ph-capture-attribute-action="select-song">
						{{getSongName(state, idx)}}
					</a>
					<a href="javascript:" class="action rename" v-tooltip="i18n.t('song-picker.rename-tooltip')"
						@click="handleRenameSong(idx)" draggable="false" data-ph-capture-attribute-action="rename-song"><fa icon="pencil-alt"/></a>
					<a href="javascript:" class="action copy" v-tooltip="i18n.t('song-picker.copy-tooltip')"
						@click="handleCopySong(idx)" draggable="false" data-ph-capture-attribute-action="copy-song"><fa icon="copy"/></a>
					<a href="javascript:" class="action remove" v-tooltip="i18n.t('song-picker.remove-tooltip')"
						@click="handleRemoveSong(idx)" draggable="false" data-ph-capture-attribute-action="remove-song"><fa icon="trash"/></a>
				</div>
				<hr class="dropdown-divider">
				<a href="javascript:" class="new-song" @click="handleCreateSong()" draggable="false"
					data-ph-capture-attribute-action="new-song"><fa icon="plus"/>{{" "}}{{i18n.t("song-picker.new-song")}}</a>
			</div>
		</Collapse>
	</div>
</template>

<style lang="scss">
	.bb-song-picker {
		margin-bottom: 8px;
		border: none;

		.card-header {
			background-color: var(--cyan);
			padding: 0;
			border: none;

			.btn {
				font-size: 1.425rem;
				display: flex;
				align-items: center;
				text-align: left;
				text-decoration: none;
				color: inherit;
				border: none;

				.fa-caret-down {
					transition: .2s linear rotate;
					margin-left: auto;
					margin-right: 10px;
				}
				&.is-open {
					.fa-caret-down {
						rotate: 180deg;
					}
				}
			}
		}

		.card-body {
			padding: 0 8px;

			.song-item {
				display: flex;
				align-items: center;

				a.song-name {
					font-size: 1.425rem;
					color: var(--bs-body-color);
					text-decoration: none;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}

				a.action {
					color: var(--bs-body-color);
					padding: 0.25rem;

					&.remove {
						margin-right: 10px;
					}
				}

				&.active a.song-name {
					font-weight: bold;
				}
			}

			hr.dropdown-divider {
				margin-left: 0;
			}

			a.new-song {
				display: block;
				font-size: 1.425rem;
				color: var(--bs-body-color);
				text-decoration: none;
			}
		}
	}
</style>
