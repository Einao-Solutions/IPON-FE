import { describe, expect, it } from 'vitest';
import { FileTypes, FormApplicationTypes, UserRoles } from '$lib/helpers';
import {
	canEditTrademarkExpiry,
	getExpiryStatus,
	getExpiryTargetEntry,
	getLatestExpiry,
	hasTrademarkExpiry,
	validateExpiryDate
} from './trademarkExpiry';

describe('trademark expiry', () => {
	it('allows only Tech and SuperAdmin to edit', () => {
		expect(canEditTrademarkExpiry([UserRoles.Tech])).toBe(true);
		expect(canEditTrademarkExpiry([UserRoles.Staff, UserRoles.SuperAdmin])).toBe(true);
		expect(canEditTrademarkExpiry([UserRoles.Staff, UserRoles.TrademarkSupport])).toBe(false);
		expect(canEditTrademarkExpiry(undefined)).toBe(false);
	});

	it('shows expiry only for trademark registration and renewal rows', () => {
		const renewal = { applicationType: FormApplicationTypes.LicenseRenewal };
		expect(hasTrademarkExpiry(FileTypes.Trademark, renewal)).toBe(true);
		expect(hasTrademarkExpiry(FileTypes.Trademark, { applicationType: FormApplicationTypes.NewApplication })).toBe(true);
		expect(hasTrademarkExpiry(FileTypes.Trademark, { applicationType: FormApplicationTypes.Assignment })).toBe(false);
		expect(hasTrademarkExpiry(FileTypes.Patent, renewal)).toBe(false);
	});

	it('picks the latest valid expiry date', () => {
		const latest = getLatestExpiry([
			{ expiryDate: '2030-01-01' },
			{ expiryDate: null },
			{ expiryDate: 'not-a-date' },
			{ expiryDate: '2044-05-10' }
		]);
		expect(latest?.toISOString().slice(0, 10)).toBe('2044-05-10');
		expect(getLatestExpiry([])).toBeNull();
	});

	it('targets the registration/renewal entry with the latest expiry, else the newest one', () => {
		const tm = FileTypes.Trademark;
		const reg = { id: 'reg', applicationType: FormApplicationTypes.NewApplication, applicationDate: '2018-01-01', expiryDate: '2025-01-01' };
		const renewal = { id: 'ren', applicationType: FormApplicationTypes.LicenseRenewal, applicationDate: '2025-01-01', expiryDate: '2039-01-01' };
		const other = { id: 'asg', applicationType: FormApplicationTypes.Assignment, applicationDate: '2026-01-01', expiryDate: '2050-01-01' };
		expect(getExpiryTargetEntry(tm, [reg, other, renewal])?.id).toBe('ren');
		expect(
			getExpiryTargetEntry(tm, [{ ...reg, expiryDate: null }, { ...renewal, expiryDate: null }])?.id
		).toBe('ren');
		expect(getExpiryTargetEntry(tm, [other])).toBeNull();
		expect(getExpiryTargetEntry(FileTypes.Patent, [renewal])).toBeNull();
	});

	it('classifies expiry status with a 90-day warning window', () => {
		const now = new Date('2026-12-03T00:00:00Z');
		expect(getExpiryStatus(new Date('2026-12-02T00:00:00Z'), now)).toBe('expired');
		expect(getExpiryStatus(new Date('2027-03-01T00:00:00Z'), now)).toBe('expiring');
		expect(getExpiryStatus(new Date('2027-06-01T00:00:00Z'), now)).toBe('active');
	});

	it('requires a valid expiry after the application date', () => {
		expect(validateExpiryDate('', '2020-01-01')).toMatch(/valid/);
		expect(validateExpiryDate('2020-01-01', '2020-01-01')).toMatch(/after/);
		expect(validateExpiryDate('2034-01-01', '2020-01-01T10:00:00Z')).toBeNull();
		expect(validateExpiryDate('2034-01-01', null)).toBeNull();
	});
});
