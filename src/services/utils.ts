import config from "../config";
import { getI18n } from "./i18n";

declare global {
	interface HTMLElement {
		_bbScroll?: {
			parent: HTMLElement;
			left: number;
			scrollingDisabled: boolean;
			targetLeft: number;
			animation?: number;
			lastUserScroll: number;
		}
	}
}

export function scrollToElement(element: HTMLElement, scrollFurther: boolean = false, force: boolean = false, elementLeft?: number): void {
	if(!element._bbScroll) {
		let left = 0;
		let curEl: HTMLElement | null = element.offsetParent as HTMLElement;
		const ov = (el: HTMLElement) => {
			const style = getComputedStyle(el);
			return style.overflowX || style.overflow;
		}
		while(curEl && [ "auto", "scroll" ].indexOf(ov(curEl) as any) == -1) {
			left += curEl.offsetLeft;
			curEl = curEl.offsetParent as HTMLElement;
		}

		if(!curEl)
			return;

		const parent = curEl;
		const state: NonNullable<HTMLElement["_bbScroll"]> = {
			parent,
			left,
			scrollingDisabled: false,
			targetLeft: parent.scrollLeft,
			lastUserScroll: 0
		};
		element._bbScroll = state;

		const pause = () => {
			state.scrollingDisabled = true;
			state.lastUserScroll = performance.now();
			state.targetLeft = parent.scrollLeft;
			if(state.animation != null) {
				cancelAnimationFrame(state.animation);
				state.animation = undefined;
			}
		};
		// Pause auto-follow on user scrolling. The scrollbar does not dispatch pointer
		// events, so we can't rely on pointerdown; instead we listen for `scroll` and
		// ignore the events produced by our own animation (see `state.animation`).
		const onScroll = () => {
			if(state.animation != null || Math.abs(parent.scrollLeft - state.targetLeft) <= 1)
				return;
			pause();
		};
		parent.addEventListener("wheel", pause, { passive: true });
		parent.addEventListener("touchstart", pause, { passive: true });
		parent.addEventListener("scroll", onScroll, { passive: true });
	}

	const state = element._bbScroll;
	const parent = state.parent;

	if(force)
		state.scrollingDisabled = false;

	const left = (elementLeft ?? element.offsetLeft) + state.left;
	const width = element.offsetWidth;
	const parentWidth = parent.clientWidth;
	const maxScroll = parent.scrollWidth - parentWidth;

	if(state.scrollingDisabled) {
		// Resume only once the user has stopped scrolling, otherwise we would start
		// animating mid-drag and fight the user.
		if(performance.now() - state.lastUserScroll > 200 &&
			left >= parent.scrollLeft && left + width <= parent.scrollLeft + parentWidth) {
			state.scrollingDisabled = false;
			state.targetLeft = parent.scrollLeft;
		}
		return;
	}

	const fac1 = (scrollFurther ? 0.1 : 0);
	const fac2 = (scrollFurther ? 0.8 : 0);

	if(left + width > state.targetLeft + parentWidth * (1-fac1))
		state.targetLeft = Math.max(0, Math.min(left + width - parentWidth * (1-fac2), maxScroll));
	else if(left < state.targetLeft)
		state.targetLeft = Math.max(0, Math.min(left - parentWidth * fac2, maxScroll));

	if(state.animation == null && Math.abs(parent.scrollLeft - state.targetLeft) > 0.5) {
		const step = () => {
			const diff = state.targetLeft - parent.scrollLeft;
			if(Math.abs(diff) <= 0.5) {
				parent.scrollLeft = state.targetLeft;
				state.animation = undefined;
				return;
			}
			parent.scrollLeft += diff * 0.6;
			state.animation = requestAnimationFrame(step);
		};
		state.animation = requestAnimationFrame(step);
	}
}

export function makeAbsoluteUrl(url: string): string {
	return new URL(url, location.href).href;
}

export function readableDate(tstamp: number, tstampBefore: number = 0, tstampAfter: number = 0): string {
	const date = new Date(tstamp*1000);
	const dateBefore = new Date(tstampBefore*1000);
	const dateAfter = new Date(tstampAfter*1000);
	const now = new Date();

	const time = (secs: boolean) => pad(date.getHours()) + ":" + pad(date.getMinutes()) + (secs ? ":" + pad(date.getSeconds()) : "");
	const daysAgo = (d: Date) => Math.round((now.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()).getTime()) / 86400000);
	const weeksAgo = (d: Date) => Math.round(daysAgo(d)/7);
	const monthsAgo = (d: Date) => Math.round(daysAgo(d)/30.436875);
	const yearsAgo = (d: Date) => Math.round(daysAgo(d)/365.2425);
	const sameMinute = (d1: Date, d2: Date) => sameDay(d1, d2) && d1.getHours() == d2.getHours() && d1.getMinutes() == d2.getMinutes();
	const sameDay = (d1: Date, d2: Date) => d1.getFullYear() == d2.getFullYear() && d1.getMonth() == d2.getMonth() && d1.getDate() == d2.getDate();
	const pad = (n: number) => (n<10 ? '0'+n : n);
	const i18n = getI18n();

	if(sameDay(date, now))
		return i18n.t("utils.time-day-and-time", { day: i18n.t("utils.time-today"), time: time(sameMinute(date, dateBefore) || sameMinute(date, dateAfter)) });

	const days = daysAgo(date);
	if(days <= 12) {
		const day = (days == 1 ? i18n.t("utils.time-yesterday") : i18n.t("utils.time-days-ago", { count: days }));
		return sameDay(date, dateBefore) || sameDay(date, dateAfter) ? (
			i18n.t("utils.time-day-and-time", { day, time: time(sameMinute(date, dateBefore) || sameMinute(date, dateAfter)) })
		) : day;
	}

	const weeks = weeksAgo(date);
	if(weeks <= 6 && weeks != weeksAgo(dateBefore) && weeks != weeksAgo(dateAfter))
		return i18n.t("utils.time-weeks-ago", { count: weeks });

	const months = monthsAgo(date);
	if(weeks > 6 && months <= 10 && months != monthsAgo(dateBefore) && weeks != monthsAgo(dateAfter))
		return i18n.t("utils.time-months-ago", { count: months });

	const years = yearsAgo(date);
	if(months > 10 && years != yearsAgo(dateBefore) && years != yearsAgo(dateAfter))
		return i18n.t("utils.time-years-ago", { count: years });

	const month = [
		() => i18n.t("utils.time-month-jan"),
		() => i18n.t("utils.time-month-feb"),
		() => i18n.t("utils.time-month-mar"),
		() => i18n.t("utils.time-month-apr"),
		() => i18n.t("utils.time-month-may"),
		() => i18n.t("utils.time-month-jun"),
		() => i18n.t("utils.time-month-jul"),
		() => i18n.t("utils.time-month-aug"),
		() => i18n.t("utils.time-month-sep"),
		() => i18n.t("utils.time-month-oct"),
		() => i18n.t("utils.time-month-nov"),
		() => i18n.t("utils.time-month-dec"),
	][date.getMonth()]();
	const day = pad(date.getDate());
	const fullDay = date.getFullYear() != now.getFullYear() ? i18n.t("utils.time-day-with-year", { day, month, year: date.getFullYear() }) : i18n.t("utils.time-day-without-year", { day, month });
	if(sameDay(date, dateBefore) || sameDay(date, dateAfter))
		return i18n.t("utils.time-day-and-time", { day: fullDay, time: time(sameMinute(date, dateBefore) || sameMinute(date, dateAfter)) });
	else
		return fullDay;
}

export function isoDate(tstamp: number): string {
	const d = new Date(tstamp*1000);
	const pad = (n: number) => (n<10 ? '0'+n : n);
	return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getTuneOfTheYear(): string {
	const tunes = Array.isArray(config.tuneOfTheYear) ? config.tuneOfTheYear : [config.tuneOfTheYear];
	return tunes[Math.floor(Math.random() * tunes.length)];
}