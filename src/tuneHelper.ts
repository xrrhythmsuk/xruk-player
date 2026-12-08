import { LegacyVolumeHack } from "./state/pattern"

export function stretch(from: number, to: number, pattern: string): string {
	return pattern.split("").concat([""]).join(repeat((to / from) - 1, " "));
}

export function repeat(n: number, pattern: string): string {
	let ret = "";
	for (let i = 0; i < n; i++)
		ret += pattern;
	return ret;
}

export function crescendo(length: number, start: number = 0): LegacyVolumeHack {
	const r: LegacyVolumeHack = {};
	const startVolume = .2;
	const volumeStep = (1 - startVolume) / (length - 1);
	for (let i = 0; i < length; i++)
		r[start + i] = startVolume + volumeStep * i;
	return r;
}

export function decrescendo(length: number): LegacyVolumeHack {
	const r: LegacyVolumeHack = {};
	const volumeStep = 0.8 / (length - 1);
	for (let i = 0; i < length; i++)
		r[i] = 1 - volumeStep * i;
	return r;
}
