<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Label } from '$lib/components/ui/label';
	import { Input } from '$lib/components/ui/input';
	import MultiselectDropdown from '$lib/components/ui/multiselect-dropdown/MultiselectDropdown.svelte';
	import { ApplicationStatuses, FilingType, FormApplicationTypes } from '$lib/helpers';
	import * as Popover from '$lib/components/ui/popover';
	import { Button } from '$lib/components/ui/button';
	import { cn } from '$lib/utils';
	import CalendarIcon from 'lucide-svelte/icons/calendar';
	import { DateFormatter, getLocalTimeZone } from '@internationalized/date';
	import { Calendar } from '$lib/components/ui/calendar';
	import Icon from '@iconify/svelte';
	import { goto } from '$app/navigation';
	export let open: boolean = false;
	export let onclose: () => void;
	export const data: unknown = undefined;
	export let onSearchPressed: (otherData: { [key: string]: any }) => void;
	let title: string | null = '';
	let selectedFiles: FilingType[] = [];
	let selectedStatuses: ApplicationStatuses[] = [];
	let selectedAppTypes: FormApplicationTypes[] = [];
	let priorityNumber: string | null = '';
	let startDate=""
	let endDate=""
	function appStatuses() {
		let mapped = [];
		for (let i = 0; i < Object.values(ApplicationStatuses).length; i++) {
			mapped.push({
				key: i,
				value: Object.values(ApplicationStatuses)[i]
			});
		}
		return mapped;
	}
	function appTypes() {
		return [
			{ key: 0, value: 'New Application' },
			{ key: 1, value: 'Renewal' },
			{ key: 2, value: 'Data Update' },
			{ key: 3, value: 'Data Capture' }
		];
	}
	const df = new DateFormatter('en-GB', {
		dateStyle: 'long'
	});
	let isSearching: boolean = false;
	function clearFilters() {
		title = '';
		priorityNumber = '';
		startDate = '';
		endDate = '';
	}
	async function searchFiles() {
		isSearching = true;
		let otherData: { [key: string]: any } = {}
		if (title){
			otherData.title=title
		}
		if (priorityNumber){
			otherData.PriorityNumber = priorityNumber
		}
		if (startDate !== "") {
			otherData.startDate=startDate
		}

		if (endDate !== "") {
			otherData.endDate=endDate
		}
		onSearchPressed(otherData)
		isSearching = false;
		onclose()
		return;
	}
</script>

<Dialog.Root bind:open onOpenChange={() => onclose()}>
	<Dialog.Content class="sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>Advanced search</Dialog.Title>
			<Dialog.Description>Narrow the file list using one or more filters.</Dialog.Description>
		</Dialog.Header>
		<form class="space-y-4" on:submit|preventDefault={() => searchFiles()}>
			<div class="space-y-1.5">
				<Label for="filter-title">Title, file number or applicant</Label>
				<Input id="filter-title" placeholder="e.g. TM/2024/001" bind:value={title} />
			</div>
			<div class="space-y-1.5">
				<Label for="filter-priority">Priority number</Label>
				<Input id="filter-priority" placeholder="Enter priority number" bind:value={priorityNumber} />
			</div>
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div class="space-y-1.5">
					<Label for="filter-start">Application start date</Label>
					<input
						id="filter-start"
						type="date"
						bind:value={startDate}
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					/>
				</div>
				<div class="space-y-1.5">
					<Label for="filter-end">Application end date</Label>
					<input
						id="filter-end"
						type="date"
						bind:value={endDate}
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					/>
				</div>
			</div>
			<Dialog.Footer class="gap-2 sm:gap-0">
				<Button type="button" variant="ghost" on:click={clearFilters}>Clear</Button>
				<Button type="submit" class="gap-2 bg-green-700 text-white hover:bg-green-800" disabled={isSearching}>
					<Icon
						class={isSearching ? '' : 'hidden'}
						icon="line-md:loading-twotone-loop"
						width="1.2rem"
						height="1.2rem"
					/>
					Search
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
