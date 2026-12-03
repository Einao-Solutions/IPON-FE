import { expect, test } from '@playwright/test';

const existingRecord = {
	fileId: 'UI-COMPARISON-001',
	fileTitle: 'Example application',
	fileType: 2,
	fileStatus: 4,
	applicantName: 'Example Applicant Limited',
	applicantAddress: '14 Example Street, Sample City',
	applicantEmail: 'contact@example.test',
	applicantPhone: '+000 000 0000',
	applicantNationality: 'Nigeria',
	fileClass: 29,
	trademarkType: 0,
	inventors: [
		{ id: 'inventor-1', name: 'Original Inventor', email: 'inventor@example.test' },
	],
	patentType: 0,
	firstPriorityInfo: [
		{ number: 'FIRST-001', country: 'Nigeria', date: '2025-01-01' },
	],
	priorityInfo: [
		{ number: 'PRIORITY-001', country: 'Nigeria', date: '2025-02-01' },
	],
};

test.beforeEach(async ({ context, page, baseURL }) => {
	await context.addCookies([
		{
			name: 'user',
			value: encodeURIComponent(JSON.stringify({
				id: 'comparison-user',
				firstName: 'Example',
				lastName: 'User',
				userRoles: [0],
				accountType: 0,
			})),
			url: baseURL ?? 'http://localhost:4173',
		},
	]);
	await context.addInitScript(() => {
		localStorage.setItem(
			'cookie_consent',
			JSON.stringify({ value: 'rejected', timestamp: Date.now() }),
		);
	});
	await page.route('**/api/**', async (route) => {
		const isRecordRequest = route.request().url().includes('/GetClericalUpdateCost');
		const fileType = isRecordRequest ? route.request().postDataJSON().FileType : null;
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			headers: { 'Access-Control-Allow-Origin': '*' },
			body: JSON.stringify(isRecordRequest ? { ...existingRecord, fileType } : {}),
		});
	});
});

test('compares only address details and keeps the remaining record collapsed', async ({
	page,
	baseURL,
}) => {
	await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/update/?fileId=UI-COMPARISON-001&fileType=2&updateType=5`);
	const current = page.getByRole('complementary', { name: 'Current information' });
	await expect(current.locator('dt')).toHaveText([
		'Applicant address',
		'Applicant email',
		'Applicant phone',
	]);
	await expect(current).toContainText(existingRecord.applicantAddress);
	await expect(current).not.toContainText(existingRecord.fileTitle);
	await expect(page.getByText(existingRecord.fileTitle, { exact: true })).toBeHidden();
	await page.getByText('Other file details', { exact: true }).click();
	await expect(page.getByText(existingRecord.fileTitle, { exact: true })).toBeVisible();
	await expect(page.getByText(existingRecord.applicantName, { exact: true })).toBeVisible();
	await page.getByText('Other file details', { exact: true }).click();

	const next = page.getByRole('region', { name: 'New information', exact: true });
	const actions = page.locator('.cu-actions');
	for (const width of [390, 1024, 1366, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		const left = await current.boundingBox();
		const right = await next.boundingBox();
		const footer = await actions.boundingBox();
		expect(left).not.toBeNull();
		expect(right).not.toBeNull();
		expect(footer).not.toBeNull();
		if (!left || !right || !footer) throw new Error('Comparison layout is missing');
		if (width >= 768) {
			expect(Math.abs(left.y - right.y)).toBeLessThan(1);
			expect(Math.abs(left.x + left.width - right.x)).toBeLessThan(1);
			expect(left.width / (left.width + right.width)).toBeCloseTo(0.45, 2);
		} else {
			expect(right.y).toBeGreaterThanOrEqual(left.y + left.height);
		}
		expect(footer.y).toBeGreaterThanOrEqual(Math.max(left.y + left.height, right.y + right.height));
		expect(footer.width).toBeGreaterThan(right.width - 1);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
	}
	await expect(page.getByRole('button', { name: 'Continue to payment' })).toHaveCount(1);
});

test('preserves the current inventor while editing the new inventor', async ({
	page,
	baseURL,
}) => {
	await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/update/?fileId=UI-COMPARISON-001&fileType=0&updateType=11`);
	const current = page.getByRole('complementary', { name: 'Current information' });
	await expect(current).toContainText('Original Inventor');
	await page.locator('.entry-toggle').click();
	await page.getByLabel('Name', { exact: true }).fill('Corrected Inventor');
	await expect(current).toContainText('Original Inventor');
	await expect(current).not.toContainText('Corrected Inventor');
	await page.getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(current).toContainText('Original Inventor');
});

test('preserves existing priority claims while editing or deleting new claims', async ({
	page,
	baseURL,
}) => {
	await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/update/?fileId=UI-COMPARISON-001&fileType=0&updateType=12`);
	const current = page.getByRole('complementary', { name: 'Current information' });
	await expect(current).toContainText('FIRST-001');
	await expect(current).toContainText('PRIORITY-001');
	await page.locator('#first-priority-number').fill('CORRECTED-FIRST');
	await page.locator('#priority-0-number').fill('CORRECTED-PRIORITY');
	await page.getByRole('button', { name: 'Delete', exact: true }).click();
	await expect(current).toContainText('FIRST-001');
	await expect(current).toContainText('PRIORITY-001');
	await expect(current).not.toContainText('CORRECTED');
});

test('limits the comparison to editable information in restricted statuses', async ({
	page,
	baseURL,
}) => {
	let status = 14;
	await page.route('**/api/files/GetClericalUpdateCost', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			headers: { 'Access-Control-Allow-Origin': '*' },
			body: JSON.stringify({ ...existingRecord, fileStatus: status, disclaimer: 'Original disclaimer' }),
		}),
	);
	const current = page.getByRole('complementary', { name: 'Current information' });
	for (status of [14, 20]) {
		await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/update/?fileId=UI-COMPARISON-001&fileType=2&updateType=6`);
		await expect(current.locator('dt')).toHaveText(['Disclaimer']);
		await expect(page.locator('#new-file-class')).toHaveCount(0);
		await expect(page.locator('#new-disclaimer')).toBeVisible();

		await page.goto(`${baseURL ?? 'http://localhost:4173'}/home/clerical-update/update/?fileId=UI-COMPARISON-001&fileType=2&updateType=7`);
		await expect(current.locator('dt')).toHaveText(['Current representation']);
		await expect(page.locator('#new-file-title')).toHaveCount(0);
		await expect(page.locator('#new-representation-type')).toBeVisible();
	}
});
