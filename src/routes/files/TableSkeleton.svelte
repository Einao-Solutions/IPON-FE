<script lang="ts">
	export let rows = 10;
	export let showToolbar = false;
</script>

<div class="motion-safe:animate-pulse" role="status" aria-label="Loading files">
	{#if showToolbar}
		<div class="flex items-center justify-between gap-4 p-4">
			<div class="h-4 w-44 rounded bg-slate-200"></div>
			<div class="flex gap-2">
				<div class="h-9 w-40 rounded-md bg-slate-100"></div>
				<div class="h-9 w-24 rounded-md bg-slate-100"></div>
			</div>
		</div>
	{/if}
	<div class="h-11 bg-muted/50"></div>
	{#each Array(rows) as _}
		<div class="flex h-14 items-center gap-6 border-b px-4 last:border-b-0">
			<div class="h-4 w-4 flex-shrink-0 rounded-sm bg-slate-200"></div>
			<div class="h-3 w-6 flex-shrink-0 rounded bg-slate-100"></div>
			<div class="h-3 w-24 flex-shrink-0 rounded bg-slate-200"></div>
			<div class="h-3 w-32 flex-shrink-0 rounded bg-slate-200"></div>
			<div class="h-6 w-20 flex-shrink-0 rounded-md bg-slate-100"></div>
			<div class="h-3 flex-1 rounded bg-slate-200"></div>
			<div class="hidden h-3 w-20 flex-shrink-0 rounded bg-slate-100 sm:block"></div>
			<div class="hidden h-3 w-12 flex-shrink-0 rounded bg-slate-100 sm:block"></div>
		</div>
	{/each}
</div>
