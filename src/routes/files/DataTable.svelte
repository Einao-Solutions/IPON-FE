<script lang="ts">
	import { createRender, createTable, Render, Subscribe } from 'svelte-headless-table';
	import { type Writable, writable } from 'svelte/store';
	import * as Dialog from "$lib/components/ui/dialog"
	import { Textarea } from '$lib/components/ui/textarea';
	import { mapStatusToString } from '$lib/designutils';
	import { mapDesignTypeToString } from '$lib/designutils';
	import {
		type AffectedFiles, ApplicationStatuses,
		baseURL,
		FormApplicationTypes,
		getPatentTypeLabel,
		getStatusColour,
		UserRoles,
		UserTypes
	} from '$lib/helpers';
	import { Button } from '$lib/components/ui/button';
	import { goto } from '$app/navigation';
	import { addHiddenColumns, addPagination, addSelectedRows, addTableFilter } from 'svelte-headless-table/plugins';
	import { page } from '$app/stores';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal';
	import { ChevronsUpDown } from 'lucide-svelte';
	import DataTableCheckbox from './data-table-checkbox.svelte';
	import TableSkeleton from './TableSkeleton.svelte';
	import CreateTicket from '../home/components/CreateTicket.svelte';
	import FilterFile from '../home/FilterFile.svelte';
	import AppStatusTag from '$lib/components/ui/ApplicationStatusTag/AppStatusTag.svelte';
	import { listOfIds, loggedInUser, queryBody, selectedFilesForAction } from '$lib/store';
	import { fileTypeToString, mapTypeToString } from '../home/components/dashboardutils';
	import Icon from '@iconify/svelte';
	import * as Table from "$lib/components/ui/table"
	import * as Pagination from "$lib/components/ui/pagination"
	import * as DropdownMenu from "$lib/components/ui/dropdown-menu"
	import { Toaster } from '$lib/components/ui/sonner';
	import { toast } from 'svelte-sonner';
	import { authFetch } from '$lib/utils/authFetch';
	export let dataList: any[] | null = [];
	let tableHeaderRows: any, tablePageRows: any, _tableAttrs: any, _tableBodyAttrs: any;
	let _hasNextPage: any, _hasPreviousPage: any, _pageIndex: any;
	let createTicket: any = null;
	let filterFiles: any = null;
	let _flatColumns: any;
	export let count:number=0;
	export let showAppStatus:boolean=true;
	export let showType:boolean=true;
	export let currentDataPage:number=0;
	export let showRenew:boolean=false;
	let _selectedDataIds: any;
	let _hiddenColumnIds: Writable<string[]>;
	let hidableCols: string[] = ['date', 'title', 'fileId', 'fileStatus', 'fileType', 'classOrType', 'status'];
	let hideForId: Record<string, boolean> = {};
	let isLoading=false;
	let _filterValue;
	let classColumnHeader = 'Class/Type';
	$: if (typeof window !== 'undefined') {
		const ft = $page.url.searchParams.get('fileType');
		if (ft === '0') classColumnHeader = 'Patent Type';
		else if (ft === '1') classColumnHeader = 'Design Type';
		else if (ft === '2') classColumnHeader = 'Class';
		else classColumnHeader = 'Class/Type';
	}
	$: {
		$_hiddenColumnIds = Object.entries(hideForId)
			.filter(([, hide]) => !hide)
			.map(([id]) => id);
	}
	$:{
		 $_pageIndex=currentDataPage
		console.log($_pageIndex)
	}
	const resultLength = [10, 15, 20, 25, 30, 35, 40, 45, 50, 75, 100];
	$: {
		const table = createTable(writable(dataList ?? []), {
			page: addPagination({ initialPageSize: $selectedResultList, serverItemCount:writable(count), serverSide:true}),
			filter: addTableFilter({
				fn: ({ filterValue, value }) => value.toLowerCase().includes(filterValue.toLowerCase())
			}),
			hide: addHiddenColumns(),
			select: addSelectedRows()
		});
		const columns = table.createColumns([
			table.column({
				accessor: '_id',
				header: (_, { pluginStates }) => {
					const { allPageRowsSelected } = pluginStates.select;
					return createRender(DataTableCheckbox, {
						checked: allPageRowsSelected,
						id:"s"
					});
				},
				cell: ({ row }, { pluginStates }) => {
					const { getRowState } = pluginStates.select;
					const { isSelected } = getRowState(row);
				let  status=writable<boolean>($selectedFilesForAction?.includes((row as any).cells[7]?.render?.()?.toString())??false);
					return createRender(DataTableCheckbox, {
						checked: status,
						id:(row as any).cells[7]?.render?.()
					});
				},
				plugins: {
					filter: {
						exclude: true
					}
				}
			}),
			table.column({
				accessor: 's/n',
				header: 'S/N',
				plugins: { filter: { exclude: true } }
			}),
			table.column({
				accessor: 'date',
				header: 'Date'
			}),
			table.column({
				accessor: 'fileId',
				header: 'File ID'
			}),
			table.column({
				accessor: 'fileStatus',
				header: 'File Status'
			}),
			table.column({
				accessor: 'title',
				header: 'Title'
			}),
			table.column({
				accessor: 'fileType',
				header: 'Type'
			}),
			table.column({
				accessor: 'classOrType',
				header: classColumnHeader,
				cell: ({ value }) => {
					return value ? value : '';
				}
			}),
			// table.column({
			// 	accessor: 'status',
			// 	header: 'Application Status'
			// }),
			// table.column({
			// 		accessor:"applicationType",
			// 		header:"sd"
			// 	}),

      table.column({
        accessor: "id",
        header: "",
        plugins: {
          filter: { exclude: true },
        },
      }),
    ]);
    const {
      headerRows,
      pageRows,
      tableAttrs,
      flatColumns,
      tableBodyAttrs,
      pluginStates,
    } = table.createViewModel(columns);
    tableHeaderRows = headerRows;
    _tableBodyAttrs = tableBodyAttrs;
    tablePageRows = pageRows;
    _tableAttrs = tableAttrs;
    const { hasNextPage, hasPreviousPage, pageIndex } = pluginStates.page;
    _hasNextPage = hasNextPage;
    _hasPreviousPage = hasPreviousPage;
    _pageIndex = pageIndex;
    const { filterValue } = pluginStates.filter;
    _filterValue = filterValue;
    const { hiddenColumnIds } = pluginStates.hide;
    const { selectedDataIds } = pluginStates.select;
    _selectedDataIds = selectedDataIds;
    _hiddenColumnIds = hiddenColumnIds;
    _flatColumns = flatColumns;
    const ids = _flatColumns.map((col: any) => col.id);
    hideForId = Object.fromEntries(ids.map((id: any) => [id, true]));
    if (showAppStatus == false) {
      hidableCols = [...hidableCols.filter((x) => x !== "status")];
      hideForId["status"] = false;
    }

    if (showType === false) {
      hidableCols = [...hidableCols.filter((x) => x !== "fileType")];
      hideForId["fileType"] = false;
    }
  }
  let currentUrl = writable<URL>($page.url);
  let currentSearchData: Record<string, any> | undefined = undefined;
  async function loadPage(
    counter: number,
    startIndex: number,
    otherdata: Record<string, any> | undefined = undefined
  ) {
    isLoading = true;
    const url = $currentUrl;
    const type = url.searchParams.get("fileType");
    const typeconverted = type
      ? (type.split(",").map(Number) as number[])
      : null;
    const PriorityNumber = url.searchParams.get("PriorityNumber");
    const priConverted = PriorityNumber ? PriorityNumber : null;
    const status = url.searchParams.get("status");
    const statusConverted = status
      ? (status?.split(",").map(Number) as number[])
      : null;
    const applicationType = url.searchParams.get("appType");
    const appTypeConverted = applicationType
      ? (applicationType?.split(",").map(Number) as number[])
      : null;

    $currentUrl.searchParams.set("quantity", counter.toString());
    $currentUrl.searchParams.set("index", startIndex.toString());
    const indexString = url.searchParams.get("index");
    const quantityString = url.searchParams.get("quantity");
    const title = url.searchParams.get("title");
    const userId = $loggedInUser?.creatorId;
    const index = indexString ? parseInt(indexString) : 0;
    const quantity = quantityString ? parseInt(quantityString) : 10;
    const fileUrl = `${baseURL}/api/files/summary?index=${index}&quantity=${quantity}`;
    let body = {
      // userType: $loggedInUser.userRoles.includes(UserRoles.StaffMenu)  ? 1:0,
      userType: $loggedInUser?.userRoles.some(role => role > UserRoles.User) ? 1 : 0,
      userId,
      types: typeconverted,
      status: statusConverted,
      applicationTypes: appTypeConverted,
      Title: title ?? null,
      PriorityNumber: priConverted,
    };
    if (otherdata) {
      currentSearchData = {};
      if (otherdata.title) {
        currentSearchData.Title = otherdata.title;
      }
      if (otherdata.PriorityNumber) {
        currentSearchData.PriorityNumber = otherdata.PriorityNumber;
      }
      if (otherdata.startDate) {
        currentSearchData.startDate = otherdata.startDate;
        $currentUrl.searchParams.set("startDate", otherdata.startDate);
      }
      if (otherdata.endDate) {
        currentSearchData.endDate = otherdata.endDate;
        $currentUrl.searchParams.set("endDate", otherdata.endDate);
      }
    }

    if (currentSearchData !== undefined) {
      body = { ...body, ...currentSearchData };
    }
    // return;
    queryBody.set(JSON.stringify(body));
    const result = await authFetch(fileUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const resp = await result.json();
    const values: any[] = resp.result;
    const filescount: number = resp.count;
    let _dataList = [];
    for (let i = 0; i < values.length; i++) {
      const curr = values[i];
      // ensure summaries is an array and guard access to the first item
      const summaries = Array.isArray(curr.summaries) ? curr.summaries : [];
      const first = summaries.length > 0 ? summaries[0] : null;

      const formattedDate = first?.applicationDate
        ? Intl.DateTimeFormat("en-NG", {
            year: "2-digit",
            month: "short",
            day: "numeric",
            weekday: "short",
            hour: "numeric",
            minute: "numeric",
          }).format(new Date(first.applicationDate))
        : "-";

      _dataList.push({
        "s/n": index + i + 1,
        date: formattedDate,
        fileId: curr.fileId ?? "-",
        fileStatus: curr.fileStatus ?? "-",
        title: curr.title ?? "-",
        fileType: fileTypeToString(curr.type),
        classOrType: curr.type === 0
          ? getPatentTypeLabel(curr.patentType ?? 0)
          : curr.type === 1
            ? (mapDesignTypeToString(curr.designType ?? 0) ?? "")
            : (curr.trademarkClass ?? curr.tradeMarkClass ?? ""),
        id: curr.id,
        status:
          summaries.length > 1
            ? "Multiple"
            : (first?.applicationStatus ?? "Unknown"),
        appType:
          summaries.length > 1
            ? "Multiple"
            : first?.applicationType
              ? mapTypeToString(first.applicationType)
              : null,
      });
    }
    dataList = [..._dataList];
    const _listOfIds = _dataList.map((x) => x.id);
    listOfIds.set(_listOfIds);
    count = filescount;
    isLoading = false;
  }

  function getAppStatus(cell: number) {
    let applicationType: FormApplicationTypes | null = dataList?.[cell]?.appType ?? null;
    return (
      applicationType !== null && applicationType !== FormApplicationTypes.None
    );
  }

  async function batchRenew() {
    localStorage.removeItem("next10Batch");
    localStorage.removeItem("currentRenewalIndex");
    await goto("/payment?type=batchrenewal");
  }

  function changeStatus() {
    newStatusSelector = true;
  }

  let newStatusSelector = false;
  let showResultLengthList: boolean = false;
  let selectedResultList = writable<number>(10);
  let showTicketCreation: boolean = false;
  let ticketData = {};
  let showFilterSheet: boolean = false;
  async function showSelections() {
    let affectedFiles: AffectedFiles[] = [];
    for (const key in $_selectedDataIds) {
      const idx = parseInt(key);
      affectedFiles.push({
        fileID: dataList?.[idx]?.fileId,
        applicant: null,
        title: dataList?.[idx]?.title,
        id: dataList?.[idx]?.id,
      });
    }
    if (createTicket === null) {
      createTicket = (await import("../home/components/CreateTicket.svelte"))
        .default as any;
    }
    const handleClose = () => {
      showTicketCreation = false;
    };
    ticketData = {
      affectedFiles: affectedFiles,
      allUserFiles: [...affectedFiles],
      onExit: handleClose,
      open: true,
    };
    showTicketCreation = true;
  }
  let filterData = {};
  async function showFilter() {
    if (filterFiles === null) {
      filterFiles = (await import("../home/FilterFile.svelte")).default as any;
      const handleClose = () => {
        showFilterSheet = false;
      };
      filterData = {
        open: true,
        onclose: handleClose,
        onSearchPressed: (data: any) => loadPage($selectedResultList, 0, data),
      };
    }
    showFilterSheet = true;
  }
  let newStatusReason = "";
  let newStatus: string | undefined;
  let isStatusUpdating = false;
  const userName = $loggedInUser?.firstName + " " + $loggedInUser?.lastName;
  function spreadAttrs(value: unknown): Record<string, unknown> {
    return (value ?? {}) as Record<string, unknown>;
  }
  async function changeStatusForAll() {
    if (isStatusUpdating) return;
    if (newStatus === undefined) return;
    if (newStatusReason === "") return;
    else {
      isStatusUpdating = true;
      const response = await authFetch(`${baseURL}/api/files/updatemanystatus`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reasons: newStatusReason,
          newStatus: newStatus,
          userId: $loggedInUser?.creatorId,
          userName: userName,
          files: $selectedFilesForAction,
        }),
      });
      if (response.ok) {
        toast.success("Successfully updated the status", {
          position: "top-right",
        });
      } else {
        toast.error("Failed to update the status", {
          position: "top-right",
        });
      }
    }
  }
</script>

<Toaster />
<Dialog.Root bind:open={newStatusSelector}>
  <Dialog.Content class="overflow-y-auto">
    <Dialog.Header>
      <Dialog.Title>Select New Status</Dialog.Title>
    </Dialog.Header>
    <div class="overflow-y-auto h-[480px]">
      {#each Object.keys(ApplicationStatuses).filter((x) => isNaN(parseInt(x)) === false) as status}
        <button
          type="button"
          class="border rounded-md w-fit {newStatus === status
            ? 'bg-green-300'
            : ''} p-2 m-2"
          on:click={() => (newStatus = status)}
        >
          {mapStatusToString(parseInt(status))}
        </button>
      {/each}
      <Textarea
        class="min-w-full min-h-48"
        placeholder="type reason for change..."
        bind:value={newStatusReason}
      />
    </div>
    <Dialog.Footer>
      <Button on:click={() => changeStatusForAll()}>
        <Icon
          class="mx-auto my-auto {isStatusUpdating ? '' : 'hidden'}"
          icon="line-md:loading-twotone-loop"
          width="1.2rem"
          height="1.2rem"
        />
        Confirm</Button
      >
      <Button on:click={() => (newStatusSelector = false)}>Cancel</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
{#if showTicketCreation}
  <svelte:component this={createTicket} {...ticketData} />
{/if}

{#if showFilterSheet}
  <svelte:component this={filterFiles} {...filterData} />
{/if}
<div class="reveal-fade overflow-hidden rounded-xl bg-background">
  <div class="flex flex-wrap items-center gap-2 p-4">
    <div class="mr-auto flex flex-wrap items-center gap-2">
      <p class="text-sm text-muted-foreground">
        {#if dataList && dataList.length > 0}
          Showing
          <span class="font-medium tabular-nums text-foreground"
            >{dataList[0]["s/n"]}–{dataList[dataList.length - 1]["s/n"]}</span
          >
          of
          <span class="font-medium tabular-nums text-foreground"
            >{count.toLocaleString()}</span
          >
          {count === 1 ? "file" : "files"}
        {:else}
          No files
        {/if}
      </p>
      {#if Object.keys($_selectedDataIds).length > 0}
        <span
          class="rounded-md bg-green-100 px-2 py-1 text-xs font-semibold text-green-800"
        >
          {Object.keys($_selectedDataIds).length} file(s) selected.
        </span>
      {/if}
    </div>
    {#if ($selectedFilesForAction?.length ?? 0) > 0}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild let:builder>
          <Button
            builders={[builder]}
            size="sm"
            class="bg-green-700 text-white hover:bg-green-800"
          >
            Actions <ChevronDown class="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item on:click={() => showSelections()}
            >Create ticket</DropdownMenu.Item
          >
          <!--					<DropdownMenu.Item on:click={() => changeStatus()}>Change Status</DropdownMenu.Item>-->
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    {/if}
    <Button variant="secondary" size="sm" on:click={() => showFilter()}>
      <SlidersHorizontal class="mr-2 h-4 w-4" />
      Advanced Search
    </Button>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild let:builder>
        <Button variant="secondary" size="sm" builders={[builder]}>
          Columns <ChevronDown class="ml-2 h-4 w-4" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        {#each _flatColumns as col}
          {#if hidableCols.includes(col.id)}
            <DropdownMenu.CheckboxItem
              bind:checked={hideForId[col.id]}
              onCheckedChange={(newv) => {
                hideForId[col.id] = !!newv;
              }}
            >
              {col.header}
            </DropdownMenu.CheckboxItem>
          {/if}
        {/each}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
    {#if showRenew}
      <Button
        size="sm"
        class="bg-green-700 text-white hover:bg-green-800"
        on:click={() => batchRenew()}>Renew all</Button
      >
    {/if}
  </div>
  {#if isLoading}
    <TableSkeleton rows={dataList?.length || 10} />
  {:else}
    <Table.Root {...$_tableAttrs}>
      <Table.Header class="[&_tr]:border-0">
        {#each $tableHeaderRows as headerRow}
          <Subscribe rowAttrs={headerRow.attrs()}>
            <Table.Row class="border-0 bg-muted/50 hover:bg-muted/50">
              {#each headerRow.cells as cell (cell.id)}
                <Subscribe attrs={cell.attrs()} let:attrs props={cell.props()}>
                  <Table.Head
                    {...spreadAttrs(attrs)}
                    class="h-11 whitespace-nowrap text-xs font-semibold uppercase tracking-wide"
                  >
                    <Render of={cell.render()} />
                  </Table.Head>
                </Subscribe>
              {/each}
            </Table.Row>
          </Subscribe>
        {/each}
      </Table.Header>
      <Table.Body {...$_tableBodyAttrs}>
        {#each $tablePageRows as row (row.id)}
          <Subscribe rowAttrs={row.attrs()} let:rowAttrs>
            <Table.Row
              {...spreadAttrs(rowAttrs)}
              data-state={$_selectedDataIds[row.id] && "selected"}
            >
              {#each row.cells as cell (cell.id)}
                <Subscribe attrs={cell.attrs()} let:attrs>
                  <Table.Cell {...spreadAttrs(attrs)} class="py-3">
                    {#if cell.id === "fileStatus"}
                      <AppStatusTag value={parseInt(cell.render())} />
                    {:else if cell.id === "status"}
                      {#if getAppStatus(row.id)}
                        <div class="grid grid-cols-1">
                          <div class="rounded bg-gray-500 p-0.5">
                            <AppStatusTag value={dataList?.[row.id]?.appType} />
                          </div>
                          <div
                            class="rounded-md p-0.5 w-fit"
                            style="background-color:{getStatusColour(
                              cell.render()
                            )}"
                          >
                            <Render of={cell.render()} />
                          </div>
                        </div>
                      {:else}
                        <div>-</div>
                        <!--										show nothing-->
                      {/if}
                    {:else if cell.id === "title"}
                      <div class="line-clamp-2 min-w-48 max-w-md text-ellipsis">
                        <a
                          class="font-medium text-foreground hover:text-green-800"
                          href={`/dataview?id=${dataList?.[row.id]?.id}`}
                        >
                          <Render of={cell.render()} />
                        </a>
                      </div>
                    {:else if cell.id === "id"}
                      <div class="flex justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          class="gap-1 text-green-800 hover:bg-green-100 hover:text-green-900"
                          on:click={() => goto(`/dataview?id=${cell.render()}`)}
                        >
                          View
                          <ArrowRight class="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    {:else if cell.id === "fileId"}
                      <a
                        class="whitespace-nowrap font-medium text-green-800 hover:text-green-900"
                        href={`/dataview?id=${dataList?.[row.id]?.id}`}
                        >{cell.render()}</a
                      >
                    {:else if cell.id === "date"}
                      <div class="whitespace-nowrap text-muted-foreground">
                        <Render of={cell.render()} />
                      </div>
                    {:else if cell.id === "s/n"}
                      <span class="tabular-nums text-muted-foreground">
                        <Render of={cell.render()} />
                      </span>
                    {:else if cell.id === "fileType"}
                      <span
                        class="rounded-md bg-muted px-1.5 py-1 text-xs font-semibold text-foreground"
                      >
                        <Render of={cell.render()} />
                      </span>
                    {:else}
                      <Render of={cell.render()} />
                    {/if}
                  </Table.Cell>
                </Subscribe>
              {/each}
            </Table.Row>
          </Subscribe>
        {:else}
          <Table.Row class="hover:bg-transparent">
            <Table.Cell
              colspan={$tableHeaderRows[0]?.cells.length ?? 1}
              class="py-16 text-center"
            >
              <p class="text-sm font-medium text-foreground">No files found</p>
              <p class="mt-1 text-sm text-muted-foreground">
                Try a different search or adjust your filters.
              </p>
            </Table.Cell>
          </Table.Row>
        {/each}
      </Table.Body>
    </Table.Root>
  {/if}
  <div
    class="flex flex-col items-center gap-3 p-4 sm:flex-row sm:justify-between"
  >
    <DropdownMenu.Root bind:open={showResultLengthList} let:ids>
      <DropdownMenu.Trigger asChild let:builder>
        <Button builders={[builder]} variant="secondary" size="sm">
          {$selectedResultList} per page
          <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content class="w-fit p-1">
        {#each resultLength as rl}
          <DropdownMenu.Item
            on:click={() => {
              selectedResultList.set(rl);
              loadPage(rl, 0);
            }}
          >
            <span>{rl}</span>
          </DropdownMenu.Item>
        {/each}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
    <Pagination.Root
      class="mx-0 w-auto"
      {count}
      perPage={$selectedResultList}
      let:pages
      let:currentPage
    >
      <Pagination.Content>
        <Pagination.Item>
          <Pagination.PrevButton
            class="h-9"
            on:click={() => {
              $_pageIndex = $_pageIndex - 1;
              loadPage($selectedResultList, $selectedResultList * $_pageIndex);
              currentDataPage = $_pageIndex;
            }}
          />
        </Pagination.Item>
        {#each pages as page (page.key)}
          {#if page.type === "ellipsis"}
            <Pagination.Item>
              <Pagination.Ellipsis />
            </Pagination.Item>
          {:else}
            <Pagination.Item>
              <Pagination.Link
                {page}
                isActive={$_pageIndex + 1 === page.value}
                class="h-9 w-9 {$_pageIndex + 1 === page.value
                  ? 'border-0 bg-green-100 font-semibold text-green-800 hover:bg-green-100 hover:text-green-800'
                  : ''}"
                on:click={() => {
                  $_pageIndex = page.value - 1;
                  loadPage(
                    $selectedResultList,
                    $selectedResultList * $_pageIndex
                  );
                  currentDataPage = $_pageIndex;
                }}
              >
                {page.value}
              </Pagination.Link>
            </Pagination.Item>
          {/if}
        {/each}
        <Pagination.Item>
          <Pagination.NextButton
            class="h-9"
            on:click={() => {
              $_pageIndex += 1;
              loadPage($selectedResultList, $selectedResultList * $_pageIndex);
              currentDataPage = $_pageIndex;
            }}
          />
        </Pagination.Item>
      </Pagination.Content>
    </Pagination.Root>
  </div>
</div>
