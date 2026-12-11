
<script lang="ts">
	/**
	 * Renders the notes of a pattern as a table, with a toolbar that allows to play the notes and various other actions,
	 * and the notes being editable (unless opened in read-only mode).
	 */
	export default {};
</script>

<script setup lang="ts">
	import config, { Instrument } from "../../config";
	import { BeatboxReference, createBeatbox, patternToBeatbox } from "../../services/player";
	import { patternEquals, updateStroke } from "../../state/pattern";
	import { normalizePlaybackSettings, PlaybackSettings, updatePlaybackSettings } from "../../state/playbackSettings";
	import { createPattern, getPatternFromState } from "../../state/state";
	import { clone } from "../../utils";
	import defaultTunes from "../../defaultTunes";
	import { isEqual } from "lodash-es";
	import StrokeDropdown from "./stroke-dropdown.vue";
	import { injectStateRequired } from "../../services/state";
	import { computed, nextTick, ref, watch } from "vue";
	import { showConfirm } from "../utils/alert";
	import vTooltip from "../utils/tooltip";
	import { CustomPopover } from "../utils/popover.vue";
	import PatternPlayerToolbar from "./pattern-player-toolbar.vue";
	import MuteButton from "../playback-settings/mute-button.vue";
	import HeadphonesButton from "../playback-settings/headphones-button.vue";
	import AbstractPlayer, { PositionData } from "../utils/abstract-player.vue";
	import { useI18n } from "../../services/i18n";

	type StrokeDropdownInfo = {
		instr: Instrument,
		i: number,
		sequence?: string
	};

	const state = injectStateRequired();

	const props = withDefaults(defineProps<{
		player?: BeatboxReference;
		tuneName: string;
		patternName: string;
		readonly?: boolean;
		closeHref?: string;
	}>(), {
		readonly: false
	});

	const emit = defineEmits<{
		close: [];
	}>();

	const i18n = useI18n();

	const pattern = computed(() => getPatternFromState(state.value, props.tuneName, props.patternName)!);
	const patternDescriptionHtml = computed(() => {
		const description = pattern.value.description?.trim();
		if(!description)
			return "";

		const escapedDescription = description
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;");

		return escapedDescription
			.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
			.replace(/\*(.*?)\*/g, "<em>$1</em>")
			.replace(/\n/g, "<br>");
	});

	const playerRef = ref<BeatboxReference>(props.player || createBeatbox(`${props.tuneName}+${props.patternName}`, true));
	const playbackSettings = ref<PlaybackSettings>({
		...normalizePlaybackSettings(state.value.playbackSettings),
		speed: pattern.value.speed,
		loop: pattern.value.loop,
		whistle: pattern.value.metronome ? 2 : false
	});
	const currentStrokeDropdown = ref<StrokeDropdownInfo>();

	const originalPattern = computed(() => defaultTunes.getPattern(props.tuneName, props.patternName));

	const upbeatBeats = computed(() => Math.ceil(pattern.value.upbeat / pattern.value.time));

	const containerRef = ref<HTMLElement>();
	const abstractPlayerRef = ref<InstanceType<typeof AbstractPlayer>>();

	// START XR
	const isCustomPattern = computed(() =>
		 !defaultTunes.getPattern(props.tuneName, props.patternName));

	// END XR

	watch([
		() => playbackSettings.value.volume,
		() => playbackSettings.value.volumes
	], () => {
		if(playbackSettings.value.volume != state.value.playbackSettings.volume || !isEqual(playbackSettings.value.volumes, state.value.playbackSettings.volumes)) {
			updatePlaybackSettings(state.value.playbackSettings, {
				volume: playbackSettings.value.volume,
				volumes: playbackSettings.value.volumes
			});
		}
	}, { deep: true });

	watch([
		() => state.value.playbackSettings.volume,
		() => state.value.playbackSettings.volumes
	], () => {
		if(playbackSettings.value.volume != state.value.playbackSettings.volume || !isEqual(playbackSettings.value.volumes, state.value.playbackSettings.volumes)) {
			playbackSettings.value.volume = state.value.playbackSettings.volume;
			playbackSettings.value.volumes = clone(state.value.playbackSettings.volumes);
		}
	}, { deep: true });

	const rawPattern = computed(() => patternToBeatbox(pattern.value, playbackSettings.value));

	const handlePosition = ({ beat }: PositionData) => {
		if(beat == null) {
			containerRef.value!.querySelector(".beat.active")?.classList.remove("active");
		} else {
			const activeBeat = containerRef.value!.querySelector(".beat.active");
			const beatEl = containerRef.value!.querySelector(`.beat-i-${Math.floor(beat)}`);
			if (activeBeat && activeBeat !== beatEl) {
				activeBeat.classList.remove("active");
			}
			if (beatEl && beatEl !== activeBeat) {
				beatEl.classList.add("active");
			}
		}
	};

	const getPositionMarkerLeft = ({ beat }: PositionData<false>) => {
		const stroke = beat * pattern.value.time;
		const strokeIdx = Math.floor(stroke);
		const strokeEl = containerRef.value!.querySelector<HTMLElement>(".stroke-i-"+strokeIdx);
		return strokeEl ? (strokeEl.offsetLeft + strokeEl.offsetWidth * (stroke - strokeIdx)) : 0;
	};

	const getBeatClass = (i: number) => {
		let positiveI = i;
		while(positiveI < 0) // Support negative numbers properly
			positiveI += 4;

		const ret = [ "beat-"+(positiveI%4), "beat-i-"+i ];
		if(positiveI%4 == 3)
			ret.push("before-bar");
		if(positiveI%4 == 0)
			ret.push("after-bar");
		return ret;
	};

	const getStrokeClass = (realI: number, instrumentKey: Instrument) => {
		let i = realI - pattern.value.upbeat;

		const ret = [
			"stroke-"+(i%pattern.value.time),
			"stroke-i-"+i
		];
		if((i+1)%pattern.value.time == 0)
			ret.push("before-beat");
		if(i%pattern.value.time == 0)
			ret.push("after-beat");
		if((i+1)%(pattern.value.time*4) == 0)
			ret.push("before-bar");
		if(i%(pattern.value.time*4) == 0)
			ret.push("after-bar");

		if(originalPattern.value && (originalPattern.value[instrumentKey][realI] || "").trim() != (pattern.value[instrumentKey][realI] || "").trim())
			ret.push("has-changes");

		if(currentStrokeDropdown?.value?.i == realI && currentStrokeDropdown?.value?.instr == instrumentKey)
			ret.push("current");

		return ret;
	};

	const setPosition = (event: MouseEvent) => {
		let tr = event.target instanceof HTMLElement ? event.target.closest("tr") : undefined;
		let firstBeat = tr?.querySelector("td.beat");

		if (tr && firstBeat) {
			let patternLength = pattern.value.length * config.playTime + pattern.value.upbeat * config.playTime / pattern.value.time;
			const trRect = tr.getBoundingClientRect();
			const beatRect = firstBeat.getBoundingClientRect();
			let pos = Math.floor(patternLength * (event.clientX - beatRect.left) / (tr.offsetWidth - beatRect.left + trRect.left));
			abstractPlayerRef.value!.setPosition(pos);
		}
	};

	const hasLocalChanges = computed(() => originalPattern.value && !patternEquals(originalPattern.value, pattern.value));

	const reset = async () => {
		if(await showConfirm({
			title: () => i18n.t("pattern-player.restore-title"),
			message: () => i18n.t("pattern-player.restore-message"),
			variant: "warning",
			okLabel: () => i18n.t("pattern-player.restore-ok")
		}))
			createPattern(state.value, props.tuneName, props.patternName, originalPattern.value || undefined);
	};

	const clickStroke = (instrumentKey: Instrument, i: number) => {
		if(isEqual(currentStrokeDropdown.value, { instr: instrumentKey, i }))
			closeStrokeDropdown();
		else {
			openStrokeDropdown({ instr: instrumentKey, i });
		}
	};

	const onStrokeChange = (newStroke: string, prev: boolean) => {
		if(currentStrokeDropdown.value && (!prev || currentStrokeDropdown.value.i > 0))
			updateStroke(pattern.value, currentStrokeDropdown.value.instr, currentStrokeDropdown.value.i - (prev ? 1 : 0), newStroke);
	};

	const onStrokePrevNext = (previous: boolean = false) => {
		if(!currentStrokeDropdown.value)
			return;

		if(previous && currentStrokeDropdown.value.i == 0 || !previous && currentStrokeDropdown.value.i >= pattern.value.length*pattern.value.time - 1)
			return;

		openStrokeDropdown({
			instr: currentStrokeDropdown.value.instr,
			i: currentStrokeDropdown.value.i + (previous ? -1 : 1)
		});
	};

	const strokeDropdownRef = ref<HTMLElement>();
	const strokeDropdownPopover = ref<CustomPopover>();

	const openStrokeDropdown = (info: StrokeDropdownInfo) => {
		currentStrokeDropdown.value = info;
	};

	const closeStrokeDropdown = () => {
		currentStrokeDropdown.value = undefined;
	};

	const scrollCurrentStrokeIntoView = () => {
		const currentStroke = containerRef.value?.querySelector<HTMLElement>(".stroke.current");
		if (currentStroke) {
			currentStroke.scrollIntoView({ block: "nearest", inline: "nearest" });
		}
	};

	watch(currentStrokeDropdown, () => {
		if (strokeDropdownPopover.value) {
			strokeDropdownPopover.value.dispose();
			strokeDropdownPopover.value = undefined;
		}

		void nextTick(() => {
			if (currentStrokeDropdown.value) {
				scrollCurrentStrokeIntoView();
				strokeDropdownPopover.value = new CustomPopover(`#bb-pattern-player-stroke-${currentStrokeDropdown.value.instr}-${currentStrokeDropdown.value.i}`, { content: strokeDropdownRef.value!, placement: 'bottom' });
				strokeDropdownPopover.value.show();
			}
		});
	}, { immediate: true });

	const changeInstr = (offset: number) => {
		if(!currentStrokeDropdown.value) return
		const index = config.instrumentKeys.indexOf(currentStrokeDropdown.value.instr) + offset;
		if(index < 0 || index >= config.instrumentKeys.length) return;
		openStrokeDropdown({
			i: currentStrokeDropdown.value.i,
			instr: config.instrumentKeys[index]
		})
	}

	const showMnemonics = ref(false);
	const mnemonicCells = function* (instrumentKey: Instrument) {
		const length = pattern.value.length*pattern.value.time + pattern.value.upbeat
		const words = pattern.value.mnemonics?.[instrumentKey] || []
		let span = 1, text = words[0]
		for(let i = 1; i <= length; i++)
		{
			const spanMax = Math.ceil((text || ' ').length / 2)
			if(words[i] || span == spanMax) {
				yield { span, text, class: getStrokeClass(i - span, instrumentKey) }
				span = 0
				text = words[i]
			}
			span++
		}
		yield { span, text, class: getStrokeClass(length - span, instrumentKey) }
	}

	const countSpan = (words : string[], index: number) => {
		let i = index + 1
		while(i < words.length && words[i] == '') i++
		return Math.min(i - index, (~~(words[index]||'').length/2));
	}
</script>


<template>
	<div :data-ph-capture-attribute-tune="tuneName" :data-ph-capture-attribute-pattern="patternName">

		<h1>
			<span>
			<a :href="`#/${readonly ? 'listen' : 'compose'}/${tuneName}/`" data-ph-capture-attribute-action="open-tune">{{state.tunes[tuneName].displayName || tuneName }}</a>
			{{state.tunes[tuneName].patterns[patternName].displayName || patternName }}
			<a
				v-if="readonly && isCustomPattern"
				:href="`#/compose/${tuneName}/${patternName}`" data-ph-capture-attribute-action="edit-pattern"><fa icon="pencil-alt"/></a>
			<a
			v-if="closeHref"
			:href="closeHref"
			@click="emit('close')"
			data-ph-capture-attribute-action="close"
			:aria-label="i18n.t('general.dialog-close')"
			:title="i18n.t('general.dialog-close')"
		><fa icon="window-close"/></a>
			</span>
		</h1>

		<p v-if="patternDescriptionHtml" class="bb-pattern-description" v-html="patternDescriptionHtml"></p>

		<PatternPlayerToolbar
			:tuneName="tuneName"
			:patternName="patternName"
			:player="playerRef"
			v-model:playbackSettings="playbackSettings"
			:readonly="readonly"
			v-model:showMnemonics="showMnemonics"
		>
			<slot />

			<button v-if="hasLocalChanges" type="button" class="btn btn-warning" @click="reset()" data-ph-capture-attribute-action="restore"><fa icon="eraser"/>{{" "}}{{i18n.t("pattern-player.restore")}}</button>
		</PatternPlayerToolbar>

		<div class="bb-pattern-player-container" ref="containerRef">
			<table class="bb-pattern-player" :class="`time-${pattern.time}`">
				<thead>
					<tr>
						<td class="instrument-operations">
							<MuteButton instrument="all" v-model:playbackSettings="playbackSettings"/>
						</td>
						<td v-for="i in upbeatBeats" :key="i" :colspan="i == 1 ? (pattern.upbeat-1) % pattern.time + 1 : pattern.time" class="beat" :class="getBeatClass(i-1 - upbeatBeats)" @click="setPosition($event)"><span>{{i - upbeatBeats}}</span></td>
						<td v-for="i in pattern.length" :key="i" :colspan="pattern.time" class="beat" :class="getBeatClass(i-1)" @click="setPosition($event)"><span>{{i}}</span></td>
					</tr>
				</thead>
				<tbody>
					<tr v-for="instrumentKey in config.instrumentKeys" :key="instrumentKey">
						<th class="d-flex gap-2">
							<div class="flex-grow-1">{{config.instruments[instrumentKey].name()}}</div>
							<div class="instrument-operations">
								<HeadphonesButton :instrument="instrumentKey" v-model:playbackSettings="playbackSettings" groupSurdos />
								<MuteButton :instrument="instrumentKey" v-model:playbackSettings="playbackSettings" />
							</div>
						</th>
						<template v-if="showMnemonics" >
							<td :key="i" v-for="(cell, i) in mnemonicCells(instrumentKey)" class="stroke mnemonic"
								:class="cell.class"
								:colspan="cell.span">
								{{cell.text}}
							</td>
						</template>
						<template v-else>
							<td v-for="i in pattern.length*pattern.time + pattern.upbeat" :key="i" class="stroke" :class="getStrokeClass(i-1, instrumentKey)" v-tooltip="config.strokesDescription[pattern[instrumentKey][i-1]]?.() || ''">
								<span v-if="readonly" class="stroke-inner">{{config.strokes[pattern[instrumentKey][i-1]] || '\xa0'}}</span>
								<a v-if="!readonly"
									href="javascript:" class="stroke-inner"
									:id="`bb-pattern-player-stroke-${instrumentKey}-${i-1}`"
									@click="clickStroke(instrumentKey, i-1)"
									draggable="false"
								>
									{{config.strokes[pattern[instrumentKey][i-1]] || '\xa0'}}
								</a>
							</td>
						</template>
					</tr>
				</tbody>
			</table>

			<AbstractPlayer
				:identifier="`${tuneName}+${patternName}`"
				:player="playerRef"
				:rawPattern="rawPattern"
				:playbackSettings="playbackSettings"
				:getLeft="getPositionMarkerLeft"
				@position="handlePosition"
				ref="abstractPlayerRef"
			/>

			<div v-if="currentStrokeDropdown" class="popover bs-popover-auto fade" ref="strokeDropdownRef">
				<div class="popover-arrow"></div>
				<div class="popover-body">
					<StrokeDropdown :instrument="currentStrokeDropdown.instr" :model-value="pattern[currentStrokeDropdown.instr][currentStrokeDropdown.i] || ' '" @change="onStrokeChange($event, false)" @change-prev="onStrokeChange($event, true)" @prev="onStrokePrevNext(true)" @next="onStrokePrevNext(false)" @prev-instrument="changeInstr(-1)" @next-instrument="changeInstr(1)" @close="closeStrokeDropdown()" />
				</div>
			</div>
		</div>
	</div>
</template>

<style lang="scss">
	@import "bootstrap/scss/functions";
	@import "bootstrap/scss/variables";
	@import "bootstrap/scss/mixins";

	.bb-pattern-description {
		margin-bottom: 2rem;
	}

	.bb-pattern-player-container {
		width: 100%;
		overflow-x: auto;
		padding: 1em 0;
		position: relative;

		@include media-breakpoint-down(sm) {
			padding: 1em 0 1em 1em;
			margin-left: -1em;
			width:100vw;
		}

		.bb-pattern-player {
			table-layout: fixed;

			.stroke {
				min-width: 2.7ex;
				border-right: 1px solid var(--bs-border-color);
				text-align: center;
				position: relative;

				&.has-changes {
					background-color: var(--bb-modified);
				}

				&.current {
					outline: 2px solid var(--bb-focus);
				}
			}

			.mnemonic {
				font-style: italic;
				text-align: left;
			}

			.stroke-inner {
				display: inline-block;
				min-width: 2.7ex;
				min-height: 1em;
				text-decoration: none;
				color: inherit;
			}

			thead td {
				border-bottom: 1px solid var(--bb-strong-border-color);
				padding-bottom: .5ex;
				background-color: var(--blue);
				color: var(--bs-body-bg);
				font-family: var(--heading-font);
				padding:2px 4px 0 0;
			}

			@include media-breakpoint-up(sm) {
				tr>*:first-child {
					left: 0;
					position: sticky;
				}
			}

			th {
				font-family: var(--heading-font);
				background-color: var(--bs-body-bg);
				z-index: 1;
			}

			.beat, .stroke.after-beat {
				border-left: 1px solid var(--bb-strong-border-color);
			}

			.stroke.after-bar, .beat.after-bar {
				border-left: 2px solid var(--bb-strong-border-color);
			}

			.instrument-operations {
				text-align: right;

				a + a {
					margin-left: 0.25rem;
				}
			}

			.beat {
				cursor: pointer;
			}

			.beat span {
				display: inline-block;
				padding: 0 .5ex;
				border-radius: 10px;
				transition: background-color 1s, color 1s;
			}

			.beat.active span {
				background-color: var(--bb-active-beat-bg);
				color: var(--bb-active-beat-color);
				transition: none;
			}

			tbody th, td.instrument-operations {
				white-space: nowrap;
			}

			.instrument-operations .inactive {
				color: #bbb;
			}

			&.time-2 {
				.stroke-inner {
					min-width: 5.4ex;
				}
			}

			&.time-12 {
				.stroke-inner {
					min-width: 1ex;
				}

				.stroke-0, .stroke-1, .stroke-3, .stroke-4, .stroke-6, .stroke-7, .stroke-9, .stroke-10 {
					border-right: none;
				}
			}

			&.time-20 {
				.stroke-inner {
					min-width: 1ex;
				}

				.stroke-0, .stroke-1, .stroke-2, .stroke-3,
				.stroke-5, .stroke-6, .stroke-7, .stroke-8,
				.stroke-10,.stroke-11,.stroke-12,.stroke-13,
				.stroke-15,.stroke-16,.stroke-17,.stroke-18 {
					border-right: none;
				}
			}
		}
	}
</style>
