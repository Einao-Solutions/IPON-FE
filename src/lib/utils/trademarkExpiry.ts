import { FileTypes, FormApplicationTypes, UserRoles } from '$lib/helpers';

export const EXPIRY_WARNING_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ExpiryStatus = 'expired' | 'expiring' | 'active';

type HistoryLike = { id?: string; applicationType?: number | null; expiryDate?: string | null };

export function canEditTrademarkExpiry(roles: UserRoles[] | null | undefined): boolean {
	return !!roles && (roles.includes(UserRoles.Tech) || roles.includes(UserRoles.SuperAdmin));
}

export function hasTrademarkExpiry(fileType: unknown, hist: HistoryLike): boolean {
	return (
		fileType === FileTypes.Trademark &&
		(hist.applicationType === FormApplicationTypes.LicenseRenewal ||
			hist.applicationType === FormApplicationTypes.NewApplication)
	);
}

function parseDate(value: string | null | undefined): Date | null {
	if (!value) return null;
	const d = new Date(value);
	return isNaN(d.getTime()) ? null : d;
}

export function getLatestExpiry(history: HistoryLike[] | null | undefined): Date | null {
	let latest: Date | null = null;
	for (const hist of history ?? []) {
		const d = parseDate(hist.expiryDate);
		if (d && (!latest || d > latest)) latest = d;
	}
	return latest;
}

/**
 * The history entry the expiry banner edits: the registration/renewal entry with the
 * latest expiry, or the most recent registration/renewal entry when none has one.
 */
export function getExpiryTargetEntry<T extends HistoryLike & { applicationDate?: string | null }>(
	fileType: unknown,
	history: T[] | null | undefined
): T | null {
	const eligible = (history ?? []).filter((h) => hasTrademarkExpiry(fileType, h));
	const time = (v: string | null | undefined) => parseDate(v)?.getTime() ?? -Infinity;
	let target: T | null = null;
	for (const hist of eligible) {
		if (
			!target ||
			time(hist.expiryDate) > time(target.expiryDate) ||
			(time(hist.expiryDate) === time(target.expiryDate) &&
				time(hist.applicationDate) > time(target.applicationDate))
		) {
			target = hist;
		}
	}
	return target;
}

export function getExpiryStatus(expiry: Date, now: Date = new Date()): ExpiryStatus {
	const diffDays = (expiry.getTime() - now.getTime()) / DAY_MS;
	if (diffDays < 0) return 'expired';
	if (diffDays <= EXPIRY_WARNING_DAYS) return 'expiring';
	return 'active';
}

/** Returns an error message, or null if the expiry date is acceptable. */
export function validateExpiryDate(
	expiryDate: string | null | undefined,
	applicationDate: string | null | undefined
): string | null {
	const expiry = parseDate(expiryDate);
	if (!expiry) return 'Please enter a valid expiry date';
	const applied = parseDate(applicationDate);
	if (applied && expiry <= applied) return 'Expiry date must be after the application date';
	return null;
}

export function toDateInputValue(value: string | null | undefined): string {
	const d = parseDate(value);
	return d ? d.toISOString().slice(0, 10) : '';
}
