import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	buildCreateFilePayload,
	createFile,
	emptyCreateFileForm,
	emptyFilePerson,
	validateCreateFileForm,
} from './createFileApi';

vi.mock('$lib/helpers', () => ({
	baseURL: 'https://example.test',
	FileTypes: { Patent: 0, Design: 1, Trademark: 2 },
}));
vi.mock('$lib/store', async () => {
	const { writable } = await import('svelte/store');
	return {
		loggedInToken: writable('file-test-token'),
		loggedInUser: writable(null),
	};
});

const now = new Date('2026-11-30T10:00:00.000Z');
const fetchMock = vi.fn();

beforeEach(() => {
	fetchMock.mockReset();
	vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('create file payload', () => {
	it('requires a File ID and rejects a blank one', () => {
		expect(validateCreateFileForm(emptyCreateFileForm())).toBe(
			'File ID is required',
		);
		expect(
			validateCreateFileForm({ ...emptyCreateFileForm(), fileId: '   ' }),
		).toBe('File ID is required');
		expect(
			validateCreateFileForm({ ...emptyCreateFileForm(), fileId: 'F/1' }),
		).toBeNull();
	});

	it('sends only the File ID, type, status and request dates for an otherwise empty form', () => {
		expect(
			buildCreateFilePayload(
				{ ...emptyCreateFileForm(), fileId: '  NG/TM/O/2026/1  ' },
				now,
			),
		).toEqual({
			fileId: 'NG/TM/O/2026/1',
			type: 2,
			fileStatus: 0,
			lastRequestDate: '2026-11-30T10:00:00.000Z',
			lastRequest: '2026-11-30T10:00:00.000Z',
		});
	});

	it('includes trademark details, the class description, people and correspondence', () => {
		const payload = buildCreateFilePayload(
			{
				...emptyCreateFileForm(),
				fileId: 'NG/TM/O/2026/2',
				fileStatus: 14,
				creatorAccount: ' agent-7 ',
				filingDate: '2024-05-01',
				fileOrigin: 'Local',
				titleOfTradeMark: ' ACME ',
				trademarkClass: 45,
				trademarkType: 0,
				trademarkLogo: 2,
				// Belongs to another file type, so it must not be sent.
				titleOfInvention: 'Ignored',
				applicants: [
					{ ...emptyFilePerson(), name: ' Ada ', email: 'ada@example.test' },
					emptyFilePerson(),
				],
				correspondence: {
					...emptyCreateFileForm().correspondence,
					name: 'Agent Ltd',
				},
			},
			now,
		);
		expect(payload).toMatchObject({
			fileId: 'NG/TM/O/2026/2',
			type: 2,
			fileStatus: 14,
			creatorAccount: 'agent-7',
			filingDate: '2024-05-01T00:00:00.000Z',
			fileOrigin: 'Local',
			titleOfTradeMark: 'ACME',
			trademarkClass: 45,
			trademarkClassDescription: expect.stringContaining('Legal services'),
			trademarkType: 0,
			trademarkLogo: 2,
			applicants: [
				{ id: expect.any(String), name: 'Ada', email: 'ada@example.test' },
			],
			correspondence: { name: 'Agent Ltd' },
		});
		expect(payload).not.toHaveProperty('titleOfInvention');
		expect(payload).not.toHaveProperty('inventors');
		expect(payload).not.toHaveProperty('filingCountry');
	});

	it.each([
		[
			0,
			{ titleOfInvention: 'Engine', patentType: 2, patentApplicationType: 0 },
			'inventors',
			['titleOfDesign', 'titleOfTradeMark', 'designCreators'],
		],
		[
			1,
			{ titleOfDesign: 'Chair', designType: 1 },
			'designCreators',
			['titleOfInvention', 'titleOfTradeMark', 'inventors'],
		],
	] as const)(
		'sends only the fields of file type %i',
		(type, expected, peopleKey, absent) => {
			const person = { ...emptyFilePerson(), name: 'Sam' };
			const payload = buildCreateFilePayload(
				{
					...emptyCreateFileForm(),
					fileId: 'F/1',
					type,
					titleOfInvention: 'Engine',
					patentType: 2,
					patentApplicationType: 0,
					titleOfDesign: 'Chair',
					designType: 1,
					titleOfTradeMark: 'ACME',
					inventors: [person],
					designCreators: [person],
				},
				now,
			);
			expect(payload).toMatchObject({
				type,
				...expected,
				[peopleKey]: [{ id: expect.any(String), name: 'Sam' }],
			});
			for (const key of absent) expect(payload).not.toHaveProperty(key);
		},
	);
});

describe('create file request', () => {
	it('posts the payload as JSON to the admin endpoint with the bearer token', async () => {
		fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
		const payload = { fileId: 'F/1', type: 2 };
		await expect(createFile(payload)).resolves.toBeUndefined();
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe('https://example.test/api/admin/CreateFile');
		expect(init.method).toBe('POST');
		expect(init.headers['Content-Type']).toBe('application/json');
		expect(init.headers.Authorization).toBe('Bearer file-test-token');
		expect(JSON.parse(init.body)).toEqual(payload);
	});

	it.each([
		[409, null, {}, 'A file with this File ID already exists.'],
		[
			409,
			JSON.stringify({ message: 'File F/1 already exists.' }),
			{ 'Content-Type': 'application/json' },
			'File F/1 already exists.',
		],
		[400, 'FileId is required.', {}, 'FileId is required.'],
		[400, null, {}, 'File ID is not already in use'],
		[403, null, {}, 'SuperAdmin access is required'],
	] as const)(
		'surfaces a readable error for HTTP %i with body %j',
		async (status, body, headers, message) => {
			fetchMock.mockResolvedValue(new Response(body, { status, headers }));
			await expect(createFile({ fileId: 'F/1' })).rejects.toThrow(message);
		},
	);
});
