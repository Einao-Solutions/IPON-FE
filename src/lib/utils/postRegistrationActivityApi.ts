import {
	RoleApiError,
	get,
	pageParams,
	setDateRange,
	type RolePage,
	type RolePageFilters,
} from './userRolesApi';

export const postRegistrationActions = [
	'Approved',
	'Rejected',
	'Queried',
	'StatusChanged',
] as const;
export type PostRegistrationAction = (typeof postRegistrationActions)[number];

/**
 * Proposed backend contract:
 * GET /api/users/post-registration-activity
 *   ?skip&take&search&treatedById&applicationType&fileType&action&from&to
 * returns RolePage<PostRegistrationActivity>, newest first.
 * applicationType is a FormApplicationTypes value; fileType is a FileTypes value;
 * statuses are ApplicationStatuses values.
 */
export interface PostRegistrationActivity {
	id: string;
	treatedById: string;
	treatedByName: string;
	treatedByEmail: string;
	fileId: string;
	fileNumber: string;
	fileTitle: string | null;
	fileType: number;
	applicationId: string;
	applicationType: number;
	action: PostRegistrationAction;
	previousStatus: number | null;
	newStatus: number | null;
	comment: string | null;
	occurredAt: string;
}

export interface PostRegistrationActivityFilters extends RolePageFilters {
	treatedById?: string;
	applicationType?: number | '';
	fileType?: number | '';
	action?: PostRegistrationAction | '';
	from?: string;
	to?: string;
}

export function postRegistrationActivityParams(
	filters: PostRegistrationActivityFilters,
): URLSearchParams {
	const params = pageParams(filters);
	if (filters.action && !postRegistrationActions.includes(filters.action)) {
		throw new RoleApiError(
			'Action must be Approved, Rejected, Queried or StatusChanged.',
			400,
		);
	}
	for (const key of [
		'treatedById',
		'applicationType',
		'fileType',
		'action',
	] as const) {
		const value = filters[key];
		if (value !== undefined && value !== '') params.set(key, String(value));
	}
	setDateRange(params, filters.from, filters.to);
	return params;
}

export const postRegistrationActivityApi = {
	getActivity: async (
		filters: PostRegistrationActivityFilters,
		signal?: AbortSignal,
	) =>
		get<RolePage<PostRegistrationActivity>>(
			`post-registration-activity?${postRegistrationActivityParams(filters)}`,
			signal,
		),
};
