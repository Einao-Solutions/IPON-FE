import { expect, test } from '@playwright/test';

const records = [
	{
		fileId: 'TM/UI-PREVIEW/001',
		titleOfTradeMark: 'Example trademark',
		fileTypes: 2,
		fileStatus: 4,
		fileApplicant: 'Example Applicant Limited',
		tradeMarkClass: '29',
		tradeMarkLogo: '1',
	},
	{
		fileId: 'PT/UI-PREVIEW/002',
		titleOfInvention: 'Example invention',
		fileTypes: 0,
		fileStatus: 3,
		fileApplicant: 'Example Patent Applicant',
		patentType: 0,
		fileOrigin: 'Foreign',
	},
	{
		fileId: 'DS/UI-PREVIEW/003',
		titleOfDesign: 'Example design',
		fileTypes: 1,
		fileStatus: 7,
		fileApplicant: 'Example Design Applicant',
	},
];

test.beforeEach(async ({ context, page, baseURL }) => {
	await context.addCookies([{
		name: 'user',
		value: encodeURIComponent(JSON.stringify({
			id: 'search-preview-user',
			firstName: 'Example',
			lastName: 'User',
			userRoles: [0],
			accountType: 0,
		})),
		url: baseURL ?? 'http://localhost:4173',
	}]);
	await context.addInitScript(() => {
		sessionStorage.setItem('searchParams', JSON.stringify({
			query: 'UI-PREVIEW',
			fileType: 'Trademark',
		}));
		localStorage.setItem('cookie_consent', JSON.stringify({
			value: 'rejected',
			timestamp: Date.now(),
		}));
	});
	await page.route('**/api/**', async (route) => {
		const url = route.request().url();
		let data: unknown = {};
		if (url.includes('/GetFileByFileNumber')) {
			data = records;
		} else if (url.includes('/GetClericalUpdateCost')) {
			const request = route.request().postDataJSON();
			data = {
				fileId: request.FileNumber,
				fileType: request.FileType,
				fileStatus: 4,
				fileTitle: 'Example application',
				applicantName: 'Example Applicant',
				patentType: 0,
			};
		}
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			headers: { 'Access-Control-Allow-Origin': '*' },
			body: JSON.stringify(data),
		});
	});
});

test('shows progress and prevents duplicate selections while the form loads', async ({
	page,
	baseURL,
}) => {
	await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/search/`);
	const choices = page.getByLabel('What would you like to change?');
	await expect(choices).toHaveCount(3);

	let releaseNavigation!: () => void;
	const navigationGate = new Promise<void>((resolve) => { releaseNavigation = resolve; });
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await navigationGate;
		await route.fallback();
	});
	try {
		await choices.first().selectOption('update-name');
		await expect(page.getByRole('status').filter({ hasText: 'Opening update form...' })).toBeVisible();
		await expect(choices.first()).toHaveValue('update-name');
		for (const choice of await choices.all()) await expect(choice).toBeDisabled();
		await expect(choices.first()).toHaveAttribute('aria-busy', 'true');
	} finally {
		releaseNavigation();
	}
	await expect(page).toHaveURL(/\/clerical-update\/update\/\?/);
	const url = new URL(page.url());
	expect(url.searchParams.get('fileId')).toBe(records[0].fileId);
	expect(url.searchParams.get('fileType')).toBe('2');
	expect(url.searchParams.get('updateType')).toBe('4');
	await expect(page.getByRole('heading', { name: 'New information', exact: true })).toBeVisible();
});

for (const scenario of [
	{ record: 1, selection: 'update-title', path: 'patentclericalupdate', type: '7', foreign: 'true' },
	{ record: 1, selection: 'addorremove-applicant', path: 'patentclericalupdate', type: '8', foreign: null },
	{ record: 2, selection: 'creator-info', path: 'update', type: '2', foreign: null },
]) {
	test(`preserves ${scenario.selection} navigation for file type ${records[scenario.record].fileTypes}`, async ({
		page,
		baseURL,
	}) => {
		await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/search/`);
		await page.getByLabel('What would you like to change?').nth(scenario.record).selectOption(scenario.selection);
		await expect(page).toHaveURL(new RegExp(`/clerical-update/${scenario.path}/\\?`));
		const url = new URL(page.url());
		expect(url.searchParams.get('fileId')).toBe(records[scenario.record].fileId);
		expect(url.searchParams.get('fileType')).toBe(String(records[scenario.record].fileTypes));
		expect(url.searchParams.get('updateType')).toBe(scenario.type);
		expect(url.searchParams.get('isForeignPatent')).toBe(scenario.foreign);
	});
}

test('preserves the results table and keeps horizontal scrolling within it', async ({
	page,
	baseURL,
}) => {
	await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/search/`);
	const table = page.getByRole('table', { name: 'Clerical update search results' });
	await expect(table.getByRole('columnheader')).toHaveText([
		'S/N', 'File Number', 'Title of Trademark', 'File Applicant',
		'Class', 'Representation', 'Clerical Update',
	]);
	const rows = table.locator('tbody tr');
	await expect(rows).toHaveCount(3);
	for (const row of await rows.all()) {
		await expect(row.getByRole('cell')).toHaveCount(7);
	}
	for (const width of [320, 390, 768, 1024, 1366, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		expect(await page.evaluate(() =>
			document.documentElement.scrollWidth - document.documentElement.clientWidth,
		)).toBeLessThanOrEqual(1);
		for (const select of await page.getByLabel('What would you like to change?').all()) {
			await select.scrollIntoViewIfNeeded();
			const bounds = await select.boundingBox();
			expect(bounds).not.toBeNull();
			if (!bounds) throw new Error('Change selector is missing');
			expect(bounds.height).toBeGreaterThanOrEqual(44);
			expect(bounds.x).toBeGreaterThanOrEqual(0);
			expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
		}
		if (width <= 1024) {
			expect(await table.locator('..').evaluate((element) =>
				element.scrollWidth > element.clientWidth,
			)).toBe(true);
		}
	}
});
