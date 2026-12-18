<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import * as Table from "$lib/components/ui/table";
  import { createRoleQuery } from "$lib/utils/roleQuery";
  import { userRolesRefresh } from "$lib/utils/userRolesRefresh";
  import type { RolePage } from "$lib/utils/userRolesApi";
  import {
    postRegistrationActivityApi,
    postRegistrationActions,
    type PostRegistrationAction,
    type PostRegistrationActivity,
  } from "$lib/utils/postRegistrationActivityApi";
  import { FileTypes, FormApplicationTypes } from "$lib/helpers";
  import { mapStatusToString } from "$lib/designutils";
  import RolePagination from "./RolePagination.svelte";
  import {
    ClipboardCheck,
    Info,
    LoaderCircle,
    ShieldCheck,
    Search,
    SlidersHorizontal,
    X,
  } from "lucide-svelte";

  const applicationTypes: { id: FormApplicationTypes; name: string }[] = [
    { id: FormApplicationTypes.ChangeOfName, name: "Change of Name" },
    { id: FormApplicationTypes.ChangeOfAddress, name: "Change of Address" },
    { id: FormApplicationTypes.Assignment, name: "Assignment" },
    { id: FormApplicationTypes.Merger, name: "Merger" },
    { id: FormApplicationTypes.RegisteredUser, name: "Registered User" },
    { id: FormApplicationTypes.License, name: "License" },
    { id: FormApplicationTypes.Mortgage, name: "Mortgage" },
    { id: FormApplicationTypes.Amendment, name: "Amendment" },
    { id: FormApplicationTypes.CertifiedTrueCopy, name: "Certified True Copy" },
    { id: FormApplicationTypes.Reclassification, name: "Reclassification" },
    { id: FormApplicationTypes.ChangeOfAgent, name: "Change of Agent" },
  ];
  const fileTypes = [
    { id: FileTypes.Trademark, name: "Trademark" },
    { id: FileTypes.Patent, name: "Patent" },
    { id: FileTypes.Design, name: "Design" },
  ];
  const actionStyles: Record<PostRegistrationAction, string> = {
    Approved: "border-green-200 bg-green-50 text-green-700",
    Rejected: "border-rose-200 bg-rose-50 text-rose-700",
    Queried: "border-amber-200 bg-amber-50 text-amber-700",
    StatusChanged: "border-sky-200 bg-sky-50 text-sky-700",
  };

  const activity = createRoleQuery<RolePage<PostRegistrationActivity>>();
  let search = "";
  let pageIndex = 0;
  let pageSize = 10;
  let treatedBy: { id: string; name: string; email: string } | null = null;
  let applicationType: number | "" = "";
  let fileType: number | "" = "";
  let action: PostRegistrationAction | "" = "";
  let from = "";
  let to = "";
  let timer: ReturnType<typeof setTimeout>;
  let showFilters = false;

  $: activeFilterCount = [applicationType, fileType, action, from, to].filter(
    (value) => value !== "",
  ).length;

  function showAll() {
    search = "";
    treatedBy = null;
    applicationType = "";
    fileType = "";
    action = "";
    from = "";
    to = "";
    filtersChanged();
  }

  function actionLabel(value: PostRegistrationAction) {
    return value === "StatusChanged" ? "Status changed" : value;
  }

  function applicationTypeLabel(value: number) {
    return (
      applicationTypes.find((option) => option.id === value)?.name ??
      FormApplicationTypes[value] ??
      `Unknown (${value})`
    );
  }

  function statusLabel(value: number | null) {
    return value === null ? "" : mapStatusToString(value) || `Status ${value}`;
  }

  $: rows = [...($activity.data?.items ?? [])].sort(
    (a, b) =>
      new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
  );

  function load() {
    clearTimeout(timer);
    void activity.load((signal) =>
      postRegistrationActivityApi.getActivity(
        {
          search,
          pageIndex,
          pageSize,
          treatedById: treatedBy?.id,
          applicationType,
          fileType,
          action,
          from,
          to,
        },
        signal,
      ),
    );
  }

  function filtersChanged(debounce = false) {
    pageIndex = 0;
    activity.cancel();
    clearTimeout(timer);
    if (debounce) timer = setTimeout(load, 300);
    else load();
  }

  function filterByUser(entry: PostRegistrationActivity | null) {
    treatedBy = entry
      ? {
          id: entry.treatedById,
          name: entry.treatedByName,
          email: entry.treatedByEmail,
        }
      : null;
    filtersChanged();
  }

  onMount(() => userRolesRefresh.subscribe(load));
  onDestroy(() => {
    clearTimeout(timer);
    activity.cancel();
  });
</script>

<section
  class="users-content-card users-panel space-y-5"
  aria-label="Post-Registration Activity"
>
  <div class="users-section-heading">
    <div>
      <h2>Post-Registration Activity</h2>
      <p class="users-section-description">
        Who treated each post-registration application, what they did, and
        when.
      </p>
    </div>
    <span class="users-count-badge"
      ><ShieldCheck size={14} aria-hidden="true" />Read-only audit</span
    >
  </div>
  <div class="users-audit-note">
    <Info size={16} aria-hidden="true" />
    <p>
      Covers approvals, rejections, queries and other status changes recorded
      since tracking was introduced. Names and emails are historical snapshots
      and may differ from current profiles.
    </p>
  </div>

  {#if treatedBy}
    <div class="users-assigner-card">
      <div class="users-avatar" aria-hidden="true">
        <ClipboardCheck size={18} />
      </div>
      <div class="min-w-0 flex-1">
        <h3 class="font-semibold">Treated by {treatedBy.name}</h3>
        <p class="users-secondary-text mt-1">{treatedBy.email}</p>
      </div>
      <Button variant="outline" size="sm" on:click={() => filterByUser(null)}
        ><X size={13} aria-hidden="true" />Show all users</Button
      >
    </div>
  {/if}

  <form
    class="flex flex-wrap items-center gap-2"
    on:submit|preventDefault={() => filtersChanged()}
  >
    <Input
      id="postreg-activity-search"
      class="max-w-md flex-1"
      placeholder="Search by staff name/email or file number (optional)"
      aria-label="Search activity"
      maxlength={200}
      bind:value={search}
      on:input={() => filtersChanged(true)}
    />
    <Button type="submit">
      <Search size={14} class="mr-1.5" aria-hidden="true" />Search
    </Button>
    <Button
      type="button"
      variant="outline"
      aria-expanded={showFilters}
      on:click={() => (showFilters = !showFilters)}
    >
      <SlidersHorizontal size={14} class="mr-1.5" aria-hidden="true" />Filters{activeFilterCount
        ? ` (${activeFilterCount})`
        : ""}
    </Button>
    {#if search || activeFilterCount || treatedBy}
      <Button type="button" variant="ghost" on:click={showAll}>Show all</Button>
    {/if}
  </form>

  {#if showFilters}
  <div class="users-filter-panel sm:grid-cols-2 xl:grid-cols-3">
    <label class="space-y-1 text-sm font-medium">
      Application type
      <select
        class="h-10 w-full rounded-md border bg-background px-3"
        bind:value={applicationType}
        on:change={() => filtersChanged()}
      >
        <option value="">All post-registration types</option>
        {#each applicationTypes as option (option.id)}<option value={option.id}
            >{option.name}</option
          >{/each}
      </select>
    </label>
    <label class="space-y-1 text-sm font-medium">
      File type
      <select
        class="h-10 w-full rounded-md border bg-background px-3"
        bind:value={fileType}
        on:change={() => filtersChanged()}
      >
        <option value="">All file types</option>
        {#each fileTypes as option (option.id)}<option value={option.id}
            >{option.name}</option
          >{/each}
      </select>
    </label>
    <label class="space-y-1 text-sm font-medium">
      Action
      <select
        class="h-10 w-full rounded-md border bg-background px-3"
        bind:value={action}
        on:change={() => filtersChanged()}
      >
        <option value="">All actions</option>
        {#each postRegistrationActions as option}<option value={option}
            >{actionLabel(option)}</option
          >{/each}
      </select>
    </label>
    <label for="postreg-activity-from" class="space-y-1 text-sm font-medium">
      From (local time, inclusive)
      <Input
        id="postreg-activity-from"
        type="datetime-local"
        step="1"
        bind:value={from}
        on:change={() => filtersChanged()}
      />
    </label>
    <label for="postreg-activity-to" class="space-y-1 text-sm font-medium">
      To (local time, inclusive)
      <Input
        id="postreg-activity-to"
        type="datetime-local"
        step="1"
        bind:value={to}
        on:change={() => filtersChanged()}
      />
    </label>
  </div>
  {/if}
  <p class="text-xs text-muted-foreground">
    Latest activity first, in your local time. Click a staff name to see
    everything they treated.
  </p>

  {#if $activity.loading}
    <p role="status" class="users-state">
      <LoaderCircle size={18} class="animate-spin" aria-hidden="true" />
      Loading post-registration activity...
    </p>
  {:else if $activity.error}
    <div role="alert" class="users-error space-y-2">
      <p>{$activity.error}</p>
      {#if $activity.retryable}<Button variant="outline" on:click={load}
          >Retry</Button
        >{/if}
    </div>
  {:else if $activity.data}
    {#if rows.length === 0}
      <p class="users-state">
        {search || activeFilterCount || treatedBy
          ? "No recorded post-registration activity matches these filters."
          : "No post-registration activity has been recorded yet."}
      </p>
    {:else}
      <div class="users-table-wrap">
        <Table.Root>
          <Table.Header class="bg-muted/50">
            <Table.Row>
              <Table.Head>Treated by</Table.Head>
              <Table.Head>File</Table.Head>
              <Table.Head>Application</Table.Head>
              <Table.Head>Action</Table.Head>
              <Table.Head>Status change</Table.Head>
              <Table.Head>Date and time</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {#each rows as entry, index (`${entry.id}:${index}`)}
              <Table.Row>
                <Table.Cell>
                  {#if treatedBy}
                    <p class="font-medium">{entry.treatedByName}</p>
                  {:else}
                    <button
                      type="button"
                      class="font-medium text-left hover:underline"
                      title="Show everything treated by this user"
                      on:click={() => filterByUser(entry)}
                      >{entry.treatedByName}</button
                    >
                  {/if}
                  <p class="text-xs text-muted-foreground">
                    {entry.treatedByEmail}
                  </p>
                </Table.Cell>
                <Table.Cell>
                  <p class="font-medium">{entry.fileNumber}</p>
                  <p class="text-xs text-muted-foreground">
                    {FileTypes[entry.fileType] ?? ""}{entry.fileTitle
                      ? ` · ${entry.fileTitle}`
                      : ""}
                  </p>
                </Table.Cell>
                <Table.Cell
                  ><span class="users-role-badge"
                    >{applicationTypeLabel(entry.applicationType)}</span
                  ></Table.Cell
                >
                <Table.Cell>
                  <span
                    class="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold {actionStyles[
                      entry.action
                    ] ?? 'border-slate-200 bg-slate-50 text-slate-700'}"
                    >{actionLabel(entry.action)}</span
                  >
                  {#if entry.comment}
                    <p
                      class="mt-1 max-w-xs text-xs text-muted-foreground"
                      title={entry.comment}
                    >
                      {entry.comment}
                    </p>
                  {/if}
                </Table.Cell>
                <Table.Cell class="users-secondary-text text-xs">
                  {#if entry.previousStatus !== null || entry.newStatus !== null}
                    {statusLabel(entry.previousStatus) || "—"} → {statusLabel(
                      entry.newStatus,
                    ) || "—"}
                  {:else}—{/if}
                </Table.Cell>
                <Table.Cell class="whitespace-nowrap users-secondary-text"
                  >{new Date(entry.occurredAt).toLocaleString()}</Table.Cell
                >
              </Table.Row>
            {/each}
          </Table.Body>
        </Table.Root>
      </div>
    {/if}
    <RolePagination
      bind:pageIndex
      bind:pageSize
      totalCount={$activity.data.totalCount ?? rows.length}
      on:change={load}
    />
  {:else}
    <div class="users-state space-y-2">
      <p>No activity could be shown.</p>
      <Button type="button" variant="outline" on:click={load}>Reload</Button>
    </div>
  {/if}
</section>
