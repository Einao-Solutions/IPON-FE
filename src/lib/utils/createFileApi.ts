import { FileTypes, baseURL } from '$lib/helpers';
import { MapTradeMarkClass } from '$lib/constants';
import { authFetch } from './authFetch';
import { checkUserResponse, RoleApiError } from './userRolesApi';

/** An applicant, inventor or design creator as entered in the form. */
export interface FilePerson {
	name: string;
	country: string;
	state: string;
	city: string;
	phone: string;
	email: string;
	address: string;
}

export interface FileCorrespondence {
	name: string;
	email: string;
	phone: string;
	state: string;
	nationality: string;
	address: string;
}

/** Select fields hold '' until a value is chosen. */
export interface CreateFileForm {
	fileId: string;
	type: FileTypes;
	fileStatus: number;
	creatorAccount: string;
	filingDate: string;
	filingCountry: string;
	fileOrigin: string;
	rtmNumber: string;
	comment: string;
	titleOfInvention: string;
	patentAbstract: string;
	patentType: number | '';
	patentApplicationType: number | '';
	titleOfDesign: string;
	statementOfNovelty: string;
	designType: number | '';
	titleOfTradeMark: string;
	trademarkClass: number | '';
	trademarkType: number | '';
	trademarkLogo: number | '';
	trademarkDisclaimer: string;
	applicants: FilePerson[];
	inventors: FilePerson[];
	designCreators: FilePerson[];
	correspondence: FileCorrespondence;
}

export type CreateFilePayload = Record<string, unknown>;

export function emptyFilePerson(): FilePerson {
	return {
		name: '',
		country: '',
		state: '',
		city: '',
		phone: '',
		email: '',
		address: '',
	};
}

export function emptyCreateFileForm(): CreateFileForm {
	return {
		fileId: '',
		type: FileTypes.Trademark,
		fileStatus: 0,
		creatorAccount: '',
		filingDate: '',
		filingCountry: '',
		fileOrigin: '',
		rtmNumber: '',
		comment: '',
		titleOfInvention: '',
		patentAbstract: '',
		patentType: '',
		patentApplicationType: '',
		titleOfDesign: '',
		statementOfNovelty: '',
		designType: '',
		titleOfTradeMark: '',
		trademarkClass: '',
		trademarkType: '',
		trademarkLogo: '',
		trademarkDisclaimer: '',
		applicants: [],
		inventors: [],
		designCreators: [],
		correspondence: {
			name: '',
			email: '',
			phone: '',
			state: '',
			nationality: '',
			address: '',
		},
	};
}

/** Returns the first problem with the form, or null when it can be submitted. */
export function validateCreateFileForm(form: CreateFileForm): string | null {
	if (!form.fileId.trim()) return 'File ID is required';
	if (form.filingDate && Number.isNaN(new Date(form.filingDate).getTime())) {
		return 'Filing date is not a valid date';
	}
	return null;
}

function trimmedEntries(values: object): [string, string][] {
	return Object.entries(values)
		.map(([key, value]): [string, string] => [key, String(value).trim()])
		.filter(([, value]) => value !== '');
}

function setText(payload: CreateFilePayload, key: string, value: string) {
	const text = value.trim();
	if (text) payload[key] = text;
}

function setNumber(payload: CreateFilePayload, key: string, value: number | '') {
	if (value !== '') payload[key] = Number(value);
}

function people(rows: FilePerson[]) {
	return rows
		.map((row) => trimmedEntries(row))
		.filter((entries) => entries.length > 0)
		.map((entries) => ({
			id: crypto.randomUUID(),
			...Object.fromEntries(entries),
		}));
}

/**
 * Builds the CreateFileDto body. Only what was filled in is sent, so the
 * server keeps its own defaults for everything else, and only the fields that
 * belong to the chosen file type are included.
 */
export function buildCreateFilePayload(
	form: CreateFileForm,
	now: Date = new Date(),
): CreateFilePayload {
	const timestamp = now.toISOString();
	const type = Number(form.type);
	const payload: CreateFilePayload = {
		fileId: form.fileId.trim(),
		type,
		fileStatus: Number(form.fileStatus),
		// Both are required dates on the server with no default of their own.
		lastRequestDate: timestamp,
		lastRequest: timestamp,
	};

	setText(payload, 'creatorAccount', form.creatorAccount);
	setText(payload, 'filingCountry', form.filingCountry);
	setText(payload, 'fileOrigin', form.fileOrigin);
	setText(payload, 'rtmNumber', form.rtmNumber);
	setText(payload, 'comment', form.comment);
	if (form.filingDate) {
		payload.filingDate = new Date(form.filingDate).toISOString();
	}

	if (type === FileTypes.Patent) {
		setText(payload, 'titleOfInvention', form.titleOfInvention);
		setText(payload, 'patentAbstract', form.patentAbstract);
		setNumber(payload, 'patentType', form.patentType);
		setNumber(payload, 'patentApplicationType', form.patentApplicationType);
		const inventors = people(form.inventors);
		if (inventors.length) payload.inventors = inventors;
	} else if (type === FileTypes.Design) {
		setText(payload, 'titleOfDesign', form.titleOfDesign);
		setText(payload, 'statementOfNovelty', form.statementOfNovelty);
		setNumber(payload, 'designType', form.designType);
		const designCreators = people(form.designCreators);
		if (designCreators.length) payload.designCreators = designCreators;
	} else if (type === FileTypes.Trademark) {
		setText(payload, 'titleOfTradeMark', form.titleOfTradeMark);
		setText(payload, 'trademarkDisclaimer', form.trademarkDisclaimer);
		setNumber(payload, 'trademarkType', form.trademarkType);
		setNumber(payload, 'trademarkLogo', form.trademarkLogo);
		if (form.trademarkClass !== '') {
			const trademarkClass = Number(form.trademarkClass);
			payload.trademarkClass = trademarkClass;
			setText(
				payload,
				'trademarkClassDescription',
				MapTradeMarkClass(trademarkClass),
			);
		}
	}

	const applicants = people(form.applicants);
	if (applicants.length) payload.applicants = applicants;

	const correspondence = trimmedEntries(form.correspondence);
	if (correspondence.length) {
		payload.correspondence = Object.fromEntries(correspondence);
	}

	return payload;
}

const DUPLICATE_FILE_MESSAGE = 'A file with this File ID already exists.';

/** Creates the file. Rejects with a message that is safe to show the user. */
export async function createFile(payload: CreateFilePayload): Promise<void> {
	const response = await authFetch(`${baseURL}/api/admin/CreateFile`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload),
	});
	if (response.status === 409 && !(await response.clone().text()).trim()) {
		throw new RoleApiError(DUPLICATE_FILE_MESSAGE, 409);
	}
	await checkUserResponse(
		response,
		false,
		'The file could not be created. Check the details, and that the File ID is not already in use.',
	);
}
