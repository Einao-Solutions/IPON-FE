<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import { Button } from '$lib/components/ui/button/index.js';
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { fileTypeToString, mapTypeToString } from '../home/components/dashboardutils';
	import { writable } from 'svelte/store';
	import AppStatusTag from '$lib/components/ui/ApplicationStatusTag/AppStatusTag.svelte';
	import AppShell from '../home/AppShell.svelte';
	let previousPage: string = base;
	let currentPage=writable<URL|undefined>(undefined);
	let title:string|undefined=undefined;
	let titleType:string|undefined=undefined;
	let appStatus:number|undefined=undefined;
	let appType:number|undefined=undefined;
	let showCustomTitle:boolean=false;
	let fileType:string|undefined=undefined;
	afterNavigate(({ from, to }) => {
	//	console.log(to.url)
		if (to?.url) currentPage.set(to.url);
	//	console.log($currentPage);
	});
	$:{
		if($currentPage) {
			// The navbar search can change the query while this layout stays mounted.
			title = undefined;
			fileType = undefined;
			showCustomTitle = false;
			titleType = $currentPage.searchParams.get('titleType') ?? undefined;
			const searchTerm = $currentPage.searchParams.get('title');
		//	console.log(titleType)
			if (titleType == 'specific')
			{
				const val=$currentPage.searchParams.get('fileType')
				const num= parseInt(val ?? '0')
				title =  'All '+fileTypeToString(num)+'s';
			}
			if(titleType=='search' || (!titleType && searchTerm))
			{
				title = `Results for “${searchTerm ?? ''}”`;
			}
			if(titleType=='custom')
			{
				fileType=$currentPage.searchParams.get('fileType') ?? undefined;
				if(fileType){fileType=fileTypeToString(parseInt(fileType));}
				const applicationType= $currentPage.searchParams.get('appType');
				appType=parseInt(applicationType ?? '0')
				const status= $currentPage.searchParams.get('status')
				appStatus=parseInt(status ?? '0');
				showCustomTitle=true;
			}
			if (titleType=='renew')
			{
				title="Due for renewal"
			}
		}
	}
</script>

<AppShell>
	<!-- 64px is the navbar height the shell positions the side menu against. -->
	<div class="min-h-[calc(100dvh-64px)] bg-muted">
		<div class="mx-auto w-full max-w-[1400px] px-4 pb-10 pt-4 sm:px-6">
			<header class="mb-5">
				<Button
					variant="ghost"
					size="sm"
					class="-ml-3 gap-1.5 text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
					on:click={() => window.history.back()}
				>
					<ArrowLeft class="h-4 w-4" />
					Back
				</Button>
				<!-- The query string is only readable after navigation, so the row keeps its height until then. -->
				<div class="mt-3 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
					{#if $currentPage}
						<h1 class="reveal-fade text-2xl font-semibold tracking-tight text-foreground">
							{title ?? (showCustomTitle && fileType ? fileType : 'Files')}
						</h1>
						{#if showCustomTitle}
							<div class="reveal-fade flex flex-wrap items-center gap-2">
								<span class="rounded-md bg-background px-1.5 py-1 text-xs font-semibold text-foreground">
									{mapTypeToString(appType ?? 0)}
								</span>
								<AppStatusTag value={appStatus} />
							</div>
						{/if}
					{/if}
				</div>
			</header>
			<slot />
		</div>
	</div>
</AppShell>

