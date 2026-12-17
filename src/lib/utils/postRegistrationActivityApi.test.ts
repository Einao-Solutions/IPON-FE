import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { postRegistrationActivityApi } from './postRegistrationActivityApi';
import { RoleApiError } from './userRolesApi';

vi.mock('$lib/helpers', () => ({ baseURL: 'https://example.test' }));
vi.mock('$lib/store', async () => {
	const { writable } = await import('svelte/store');
	return {
		loggedInToken: writable('postreg-test-token'),
		loggedInUser: writable(null),
	};
});

const fetchMock = vi.fn();
const page = { items: [], totalCount: 5, skip: 0, take: 10 };

beforeEach(() => {
	fetchMock.mockReset();
	fetchMock.mockResolvedValue(
		new Response(JSON.stringify(page), { status: 200 }),
	);
	vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('post-registration activity requests', () => {
	it('sends staff, zero-valued type filters, action and UTC dates', async () => {
		await expect(
			postRegistrationActivityApi.getActivity({
				pageIndex: 2,
				pageSize: 10,
				search: 'TM/2026/1',
				treatedById: 'staff/&',
				applicationType: 9,
				fileType: 0,
				action: 'StatusChanged',
				from: '2026-03-01T10:00:00+02:00',
				to: '2026-03-01T12:00:00+02:00',
			}),
		).resolves.toEqual(page);
		const url = new URL(fetchMock.mock.calls[0][0]);
		expect(url.pathname).toBe('/api/users/post-registration-activity');
		expect(Object.fromEntries(url.searchParams)).toEqual({
			skip: '20',
			take: '10',
			search: 'TM/2026/1',
			treatedById: 'staff/&',
			applicationType: '9',
			fileType: '0',
			action: 'StatusChanged',
			from: '2026-03-01T08:00:00.000Z',
			to: '2026-03-01T10:00:00.000Z',
		});
		expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(
			'Bearer postreg-test-token',
		);
	});

	it('omits empty filters', async () => {
		await postRegistrationActivityApi.getActivity({
			pageIndex: 0,
			pageSize: 10,
			applicationType: '',
			fileType: '',
			action: '',
		});
		expect(
			Object.fromEntries(new URL(fetchMock.mock.calls[0][0]).searchParams),
		).toEqual({ skip: '0', take: '10' });
	});

	it.each([
		{ pageIndex: 0, pageSize: 10, action: 'Deleted' as never },
		{
			pageIndex: 0,
			pageSize: 10,
			from: '2026-03-02T00:00',
			to: '2026-03-01T00:00',
		},
	])('rejects invalid filters before fetching: %j', async (filters) => {
		await expect(
			postRegistrationActivityApi.getActivity(filters),
		).rejects.toBeInstanceOf(RoleApiError);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
