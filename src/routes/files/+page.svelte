<script lang="ts">
  import { afterNavigate, goto } from "$app/navigation";
  import { base } from "$app/paths";
  import DataTable from "./DataTable.svelte";
  import TableSkeleton from "./TableSkeleton.svelte";
  import type { PageServerData } from "../../../.svelte-kit/types/src/routes/$types";
  import { onMount } from "svelte";
  import { page } from "$app/stores";
  import { baseURL, UserRoles } from "$lib/helpers";
  import {
    fileTypeToString,
    mapTypeToString,
  } from "../home/components/dashboardutils";
  import { getPatentTypeLabel } from "$lib/helpers";
  import { mapDesignTypeToString } from "$lib/designutils";
  import { writable } from "svelte/store";
  import {
    listOfIds,
    loggedInUser,
    queryBody,
    loggedInToken,
  } from "$lib/store";
  import { authFetch } from "$lib/utils/authFetch";

  export let dataList: any[] | null = null;
  let count: number = 0;
  let previousPage: string = base;
  let isLoading = writable<boolean>(true);
  let currentPage: number = 0;
  let currentUrl = writable<URL>($page.url);
  export const serverData: PageServerData = undefined as any;
  afterNavigate(({ from, to }) => {
    previousPage = from?.url.pathname || previousPage;
    // The navbar search navigates to this same route, which keeps the page
    // mounted, so the list has to be reloaded for the new query here.
    if (to?.url && from && from.route.id === to.route.id) {
      currentUrl.set(to.url);
      loadData();
    }
  });
  function paginated(startIndex: number, count: number, _currentPage: number) {
    currentPage = _currentPage;
    $currentUrl.searchParams.set("quantity", count.toString());
    $currentUrl.searchParams.set("index", startIndex.toString());
    loadData();
  }
  onMount(async () => {
    var cookieUser = document.cookie
      .split(";")
      .find((x) => x.startsWith(" user=") || x.startsWith("user="));
    if (!cookieUser) {
      await goto("/auth/");
      return;
    } else {
      var user = cookieUser.trimStart();
      user = user.slice(5);
      loggedInUser.set(JSON.parse(decodeURIComponent(user)));
      await loadData();
    }
  });
  let showRenew: boolean = false;
  let latestLoad = 0;
  async function loadData() {
    const loadId = ++latestLoad;
    isLoading.set(true);
    if (!$currentUrl) return;
    const url = $currentUrl;
    const type = url.searchParams.get("fileType");
    const typeconverted = type
      ? (type.split(",").map(Number) as number[])
      : null;
    const PriorityNumber = url.searchParams.get("PriorityNumber");
    const priConverted = PriorityNumber ? PriorityNumber : null;
    const status = url.searchParams.get("status");
    // showRenew=status==="1" &&  $loggedInUser.type===UserTypes.User;
    const statusConverted = status
      ? (status?.split(",").map(Number) as number[])
      : null;
    const applicationType = url.searchParams.get("appType");
    const appTypeConverted = applicationType
      ? (applicationType?.split(",").map(Number) as number[])
      : null;
    const indexString = url.searchParams.get("index");
    const quantityString = url.searchParams.get("quantity");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const title = url.searchParams.get("title");
    const userId = $loggedInUser?.creatorId ?? $loggedInUser?.id;
    const index = indexString ? parseInt(indexString) : 0;
    const quantity = quantityString ? parseInt(quantityString) : 10;
    const fileUrl = `${baseURL}/api/files/summary?index=${index}&quantity=${quantity}`;

    const body: Record<string, any> = {
      userType: $loggedInUser?.userRoles.some((role) => role > UserRoles.User)
        ? 1
        : 0,
      userId,
      types: typeconverted,
      status: statusConverted,
      applicationTypes: appTypeConverted,
      Title: title ?? null,
      PriorityNumber: priConverted,
    };
    if (startDate != null) {
      body.startDate = startDate;
    }
    if (endDate != null) {
      body.endDate = endDate;
    }

    queryBody.set(JSON.stringify(body));

    const result = await authFetch(fileUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${$loggedInToken}`,
      },
      body: JSON.stringify({ ...body }),
    });

    const resp = await result.json();
    // A newer search started while this one was in flight.
    if (loadId !== latestLoad) return;

    // Handle potential undefined response
    if (!resp || !resp.result) {
      console.error("❌ API Response Error:", {
        response: resp,
        status: result.status,
        statusText: result.statusText,
      });
      isLoading.set(false);
      return;
    }

    const values: any[] = resp.result || [];
    const filescount: number = resp.count || 0;
    let _dataList = [];
    for (let i = 0; i < values.length; i++) {
      const curr: any = values[i];
      const allPending: any[] = Array.isArray(curr.summaries)
        ? curr.summaries
        : [];
      const first = allPending.length > 0 ? allPending[0] : null;

      const applicationDate =
        curr?.filingDate ?? curr.createdAt ?? new Date().toISOString();
      const formattedDate = Intl.DateTimeFormat("en-NG", {
        year: "numeric",
        month: "short",
        day: "numeric",
        weekday: "short",
        // hour: "numeric",
        // minute: "numeric",
        timeZone: "UTC",
      }).format(new Date(applicationDate));

      _dataList.push({
        "s/n": i + 1,
        date: formattedDate,
        fileId: curr.fileId,
        fileStatus: curr.fileStatus,
        title: curr.title,
        fileType: fileTypeToString(curr.type),
        classOrType: curr.type === 0
          ? getPatentTypeLabel(curr.patentType ?? 0)
          : curr.type === 1
            ? (mapDesignTypeToString(curr.designType ?? 0) ?? "")
            : (curr.trademarkClass ?? curr.tradeMarkClass ?? ""),
        id: curr.id,
        status:
          allPending.length > 1
            ? "Multiple"
            : (first?.applicationStatus ?? "Unknown"),
        appType:
          allPending.length > 1
            ? "Multiple"
            : first
              ? mapTypeToString(first.applicationType)
              : "Unknown",
      });
    }
    dataList = [..._dataList];
    const _listOfIds = _dataList.map((x) => x.id);
    listOfIds.set(_listOfIds);
    count = filescount;
    isLoading.set(false);
  }
</script>

{#if $isLoading}
  <div class="overflow-hidden rounded-xl bg-background">
    <TableSkeleton showToolbar />
  </div>
{:else}
  <DataTable
    {dataList}
    showAppStatus={false}
    showType={true}
    {count}
    {showRenew}
  />
{/if}
