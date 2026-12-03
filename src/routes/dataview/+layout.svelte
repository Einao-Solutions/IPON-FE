<script lang="ts">
  import Check from "lucide-svelte/icons/check";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import ChevronLeft from "lucide-svelte/icons/chevron-left";
  import ChevronRight from "lucide-svelte/icons/chevron-right";
  import LoaderCircle from "lucide-svelte/icons/loader-circle";
  import Search from "lucide-svelte/icons/search";
  import { type DateValue, parseDate } from "@internationalized/date";
  import dayjs from "dayjs";
  import { toast } from "svelte-sonner";
  import { afterNavigate, goto } from "$app/navigation";
  import AppStatusTag from "$lib/components/ui/ApplicationStatusTag/AppStatusTag.svelte";
  import { Button } from "$lib/components/ui/button";
  import * as Dialog from "$lib/components/ui/dialog";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
  import { Toaster } from "$lib/components/ui/sonner";
  import {
    type ApplicationHistoryType,
    ApplicationStatuses,
    baseURL,
    FilingType,
    getStatusColour,
    type PatentData,
    UserRoles,
  } from "$lib/helpers";
  import {
    appattachmentsData,
    applicationData,
    applicationMode,
    applicationScreen,
    formsData,
    listOfIds,
    loggedInUser,
    newApplicationType,
    queryBody,
    savePageData,
    validatedPages,
    validatePage,
  } from "$lib/store";
  import { authFetch } from "$lib/utils/authFetch";
  import AppShell from "../home/AppShell.svelte";
  import {
    CanTreatApplication,
    CanUpdateApplication,
    getStatuses,
    mapStatusOptionToString,
    parseLoggedInUser,
  } from "./datahelpers";

  const surfaceButton = "bg-background text-foreground hover:bg-background/60";
  const primaryButton = "bg-green-700 text-white hover:bg-green-800";
  const dialogClass =
    "flex max-h-[90vh] w-11/12 flex-col gap-0 overflow-hidden border-0 p-0 sm:rounded-xl";
  const sectionLabel =
    "text-xs font-semibold uppercase tracking-wide text-muted-foreground";

  // undefined until the first navigation tells us which file to show.
  let requestedId: string | null | undefined = undefined;
  let latestLoad = 0;
  let isDataLoading = true;
  let loadFailed = false;

  let treatApplicationDialog = false;
  let treatConfirmationDialog = false;
  let selectedApplication: ApplicationHistoryType | null = null;
  let selectedStatus: ApplicationStatuses | null = null;
  let newStatusReason = "";
  let isSaving = false;

  // Other parts of the page replace the file in the store after an update, so
  // everything here is derived from it rather than from the first response.
  $: fileData = $applicationData as any;
  $: userRoles = $loggedInUser?.userRoles ?? [];
  $: applicationHistory = (fileData?.applicationHistory ??
    []) as ApplicationHistoryType[];
  $: canUpdate = fileData
    ? CanUpdateApplication(
        $loggedInUser?.id?.toString() ?? "",
        fileData.creatorAccount ?? "",
        userRoles,
        fileData.fileStatus,
      )
    : false;
  $: canTreat = fileData
    ? CanTreatApplication(
        userRoles,
        fileData.type,
        fileData.fileStatus,
        applicationHistory.map((x) => x.currentStatus) as [],
      )
    : false;
  $: isStaff = userRoles.some((role) =>
    [UserRoles.Staff, UserRoles.Tech, UserRoles.SuperAdmin].includes(role),
  );
  $: canUpdateRecord =
    canUpdate &&
    userRoles.includes(UserRoles.Tech) &&
    fileData?.type === FilingType.Design;
  $: treatOptions = [
    ...(canTreat && applicationHistory[0]
      ? [{ label: "Treat New Application", application: applicationHistory[0] }]
      : []),
    ...applicationHistory
      .filter((x) => x.applicationType === 1)
      .map((renewal, i) => ({
        label: `Treat Renewal Application ${i + 1}`,
        application: renewal,
      }))
      .filter(({ application }) =>
        CanTreatApplication(
          userRoles,
          fileData.type,
          (application.currentStatus ?? 0) as ApplicationStatuses,
          [],
        ),
      ),
  ];
  $: treatStatuses = selectedApplication
    ? getStatuses(
        selectedApplication.currentStatus as ApplicationStatuses,
        fileData?.type ?? 0,
      )
    : [];
  $: canContinue = newStatusReason !== "" && selectedStatus !== null;
  $: searchReport = getAwaitingExaminerEntry(selectedApplication);

  // The shell's links and the previous/next buttons navigate to this same
  // route, which keeps the layout mounted, so the file is reloaded here.
  afterNavigate(({ to }) => {
    const id = to?.url.searchParams.get("id") ?? null;
    if (id !== requestedId) loadData(id);
  });

  async function loadData(id: string | null) {
    const loadId = ++latestLoad;
    requestedId = id;
    isDataLoading = true;
    loadFailed = false;
    try {
      if (!$loggedInUser) {
        // Redirects to the login page itself when there is no user cookie.
        const user = parseLoggedInUser(document.cookie);
        if (!user) return;
        loggedInUser.set(user);
      }
      if (!id) throw new Error("No file id was provided");
      const res = await authFetch(
        `${baseURL}/api/files/${encodeURIComponent(id)}`,
      );
      if (!res.ok) throw new Error(`File request failed (${res.status})`);
      const file = await res.json();
      // A newer navigation started while this one was in flight.
      if (loadId !== latestLoad) return;
      applicationData.set(file);
    } catch (error) {
      if (loadId !== latestLoad) return;
      console.error("Failed to load file", error);
      loadFailed = true;
    }
    isDataLoading = false;
  }

  function showFile(id: string | undefined) {
    if (!id) {
      toast.info("No more files of selected type available", {
        position: "top-right",
      });
      return;
    }
    // Replacing the entry keeps Back pointing at the list the user came from.
    goto(`/dataview?id=${encodeURIComponent(id)}`, { replaceState: true });
  }

  function gotoPrevious() {
    const index = $listOfIds.indexOf(requestedId ?? "");
    showFile(index > 0 ? $listOfIds[index - 1] : undefined);
  }

  function gotoNext() {
    const index = $listOfIds.indexOf(requestedId ?? "") + 1;
    // Fetch the next batch of ids shortly before the list runs out.
    if (index + 2 === $listOfIds.length) getNextIds();
    showFile($listOfIds[index]);
  }

  async function getNextIds() {
    const response = await authFetch(
      `${baseURL}/api/files/GetListOfIds?index=${$listOfIds.length}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: $queryBody,
      },
    );
    const result = await response.json();
    if (response.ok) {
      listOfIds.update((ids) => [...ids, ...result]);
    }
  }

  function updateApplication() {
    newApplicationType.set(fileData.type);
    applicationMode.set(1);
    if (fileData.priorityInfo) {
      (fileData as PatentData)?.priorityInfo?.forEach((x) => {
        if (x.date.includes("/")) {
          x.date = dayjs(x.date, "M/D/YYYY").format("YYYY-MM-DD");
        } else {
          (x as unknown as { date: DateValue }).date = parseDate(x.date);
        }
      });
    }
    formsData.set([]);
    applicationScreen.set(0);
    appattachmentsData.set([{ name: "", data: [] }]);
    savePageData.set(null);
    validatedPages.set([]);
    validatePage.set(null);
    applicationData.set(fileData);
    goto(`/application?type=${fileData.type}`);
  }

  function resetForm() {
    selectedStatus = null;
    newStatusReason = "";
  }

  function treatApplication(application: ApplicationHistoryType) {
    if (
      application.applicationType == 1 &&
      [
        ApplicationStatuses.AwaitingSearch,
        ApplicationStatuses.AwaitingExaminer,
        ApplicationStatuses.Re_conduct,
        ApplicationStatuses.Rejected,
        ApplicationStatuses.KivExaminer,
        ApplicationStatuses.KivSearch,
      ].includes(applicationHistory[0]?.currentStatus as ApplicationStatuses)
    ) {
      toast.error(
        "A Renewal Application cannot be treated until the new application is treated",
        { position: "top-right" },
      );
      return;
    }
    selectedApplication = application;
    treatApplicationDialog = true;
  }

  function getAwaitingExaminerEntry(
    application: ApplicationHistoryType | null,
  ): { message?: string; user?: string } | null {
    if (application?.currentStatus !== ApplicationStatuses.AwaitingExaminer) {
      return null;
    }
    const history = (application.statusHistory ?? []) as any[];
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i]?.afterStatus === ApplicationStatuses.AwaitingExaminer) {
        return history[i];
      }
    }
    return null;
  }

  function getDates() {
    return applicationHistory
      .filter((y) => y.applicationType == 0 || y.applicationType == 1)
      .map((x) => x.expiryDate);
  }

  async function saveNewStatus() {
    isSaving = true;
    const body = {
      beforeStatus: selectedApplication?.currentStatus,
      afterStatus: selectedStatus,
      message: newStatusReason,
      user: $loggedInUser?.firstName + " " + $loggedInUser?.lastName,
      userId: $loggedInUser?.id ?? $loggedInUser?.creatorId,
      applicationType: selectedApplication?.applicationType,
      fileId: fileData?.id,
      applicationId: selectedApplication?.id,
      fieldToUpdate: selectedApplication?.fieldToChange,
      newValue: selectedApplication?.newValue,
      fileType: fileData?.type,
      fileNumber: fileData?.fileId,
      dates: getDates(),
    };
    try {
      const res = await authFetch(
        `${baseURL}/api/files/UpdateApplicationStatus`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!res.ok) throw new Error(`Status update failed (${res.status})`);
      applicationData.set((await res.json()) as PatentData);
      treatApplicationDialog = false;
      treatConfirmationDialog = false;
      resetForm();
      toast.success("Successfully updated status", { position: "top-right" });
    } catch (error) {
      console.error("Failed to update application status", error);
      toast.error("Failed to update status", { position: "top-right" });
    } finally {
      isSaving = false;
    }
  }

  function searchAvailability() {
    const searchParams = {
      query: fileData?.titleOfTradeMark?.split(" ")[0],
      classId: fileData?.trademarkClass,
      fileType: fileData?.type,
    };
    sessionStorage.setItem("searchParams", JSON.stringify(searchParams));
    window.open(`/availabilitysearch`, "_blank");
  }

  async function opposeFile(fileNumber: string, reason: string) {
    isSaving = true;
    try {
      const response = await authFetch(
        `${baseURL}/api/opposition/StaffOpposition`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileNumber,
            staffOpposition: true,
            staffId: $loggedInUser?.id,
            reason,
          }),
        },
      );
      if (!response.ok) throw new Error("Opposition request failed");
      toast.success("Successfully filed opposition", { position: "top-right" });
      treatApplicationDialog = false;
      resetForm();
    } catch (error) {
      console.error("Failed to file opposition", error);
      toast.error("Failed to file opposition", { position: "top-right" });
    } finally {
      isSaving = false;
    }
  }

  async function publishFile(fileNumber: string, reason: string | null) {
    isSaving = true;
    try {
      const response = await authFetch(
        `${baseURL}/api/publication/SavePublication`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileNumber,
            staffId: $loggedInUser?.id,
            staffName: $loggedInUser?.firstName + " " + $loggedInUser?.lastName,
            comment: reason,
            isManualPublication: true,
          }),
        },
      );
      if (!response.ok) throw new Error("Publication request failed");
      toast.success("Successfully published file", { position: "top-right" });
      treatApplicationDialog = false;
      resetForm();
    } catch (error) {
      console.error("Failed to publish file", error);
      toast.error("Failed to publish file", { position: "top-right" });
    } finally {
      isSaving = false;
    }
  }
</script>

<Toaster />

<Dialog.Root bind:open={treatApplicationDialog} onOpenChange={resetForm}>
  <Dialog.Content class="{dialogClass} max-w-xl">
    <Dialog.Header class="px-6 pb-4 pt-6">
      <Dialog.Title>Treat application</Dialog.Title>
      <Dialog.Description>
        Choose a new status and provide a reason for the change.
      </Dialog.Description>
    </Dialog.Header>

    <div class="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-2">
      {#if fileData}
        {@const applicants = fileData.applicants ?? []}
        {@const suffix = applicants.length > 1 ? " et al." : ""}
        <dl
          class="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 rounded-lg bg-muted/60 px-4 py-3 text-sm"
        >
          <dt class="text-muted-foreground">File no.</dt>
          <dd class="truncate font-medium text-foreground">
            {fileData.fileId ?? "—"}
          </dd>
          <dt class="text-muted-foreground">Title</dt>
          <dd class="break-words font-medium text-foreground">
            {(fileData.type === FilingType.Patent
              ? fileData.titleOfInvention
              : fileData.type === FilingType.Design
                ? fileData.titleOfDesign
                : fileData.titleOfTradeMark) ?? "—"}
          </dd>
          <dt class="text-muted-foreground">Class</dt>
          <dd class="font-medium text-foreground">
            {fileData.type === FilingType.Trademark
              ? fileData.trademarkClass
                ? `Class ${fileData.trademarkClass}`
                : "—"
              : fileData.type === FilingType.Patent
                ? "Patent"
                : fileData.type === FilingType.Design
                  ? "Design"
                  : "—"}
          </dd>
          <dt class="text-muted-foreground">Applicant</dt>
          <dd class="break-words font-medium text-foreground">
            {applicants[0]?.name ? `${applicants[0].name}${suffix}` : "—"}
          </dd>
          <dt class="text-muted-foreground">Country</dt>
          <dd class="break-words font-medium text-foreground">
            {applicants[0]?.country
              ? `${applicants[0].country}${suffix}`
              : "—"}
          </dd>
        </dl>
      {/if}

      {#if searchReport}
        <div class="space-y-2 rounded-lg bg-muted/60 px-4 py-3">
          <p class={sectionLabel}>Search report</p>
          <p class="whitespace-pre-wrap break-words text-sm text-foreground">
            {searchReport.message ?? "—"}
          </p>
          <p class="text-xs text-muted-foreground">
            By
            <span class="font-medium text-foreground">
              {searchReport.user ?? "—"}
            </span>
          </p>
        </div>
      {/if}

      {#if selectedApplication?.currentStatus === ApplicationStatuses.AwaitingSearch || selectedApplication?.currentStatus === ApplicationStatuses.AwaitingExaminer}
        <Button variant="secondary" class="w-full" on:click={searchAvailability}>
          <Search class="mr-2 h-4 w-4" />
          Availability search
        </Button>
      {/if}

      {#if treatStatuses.length > 0}
        <div class="space-y-2">
          <p class={sectionLabel} id="treat-status-label">New status</p>
          <div
            class="flex flex-wrap gap-2"
            role="group"
            aria-labelledby="treat-status-label"
          >
            {#each treatStatuses as status}
              {@const isSelected = selectedStatus === status}
              <button
                type="button"
                aria-pressed={isSelected}
                on:click={() => (selectedStatus = status)}
                style={isSelected
                  ? `background-color: ${getStatusColour(status)};`
                  : ""}
                class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40 {isSelected
                  ? 'text-black'
                  : 'bg-muted text-foreground hover:bg-foreground/10'}"
              >
                {#if isSelected}
                  <Check class="h-3.5 w-3.5" />
                {/if}
                {mapStatusOptionToString(status)}
              </button>
            {/each}
          </div>
        </div>
      {/if}

      <div class="space-y-2">
        <label class={sectionLabel} for="treat-reason">Reason</label>
        <textarea
          id="treat-reason"
          class="block min-h-[120px] w-full rounded-lg border-0 bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40"
          placeholder="Enter a brief reason for this status change…"
          bind:value={newStatusReason}
        ></textarea>
      </div>

      {#if selectedApplication?.currentStatus === ApplicationStatuses.Publication}
        <div class="flex flex-col gap-2 sm:flex-row">
          {#if userRoles.some( (x) => [UserRoles.Tech, UserRoles.TrademarkOpposition, UserRoles.SuperAdmin].includes(x), )}
            <Button
              variant="destructive"
              class="flex-1"
              disabled={!newStatusReason || isSaving}
              on:click={() => opposeFile(fileData.fileId, newStatusReason)}
            >
              Oppose
            </Button>
          {/if}
          {#if userRoles.some( (x) => [UserRoles.Tech, UserRoles.TrademarkExaminer, UserRoles.SuperAdmin].includes(x), )}
            <Button
              class="flex-1 {primaryButton}"
              disabled={!newStatusReason || isSaving}
              on:click={() => publishFile(fileData.fileId, newStatusReason)}
            >
              Publish
            </Button>
          {/if}
        </div>
      {/if}
    </div>

    <div class="flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end">
      <Button variant="ghost" on:click={() => (treatApplicationDialog = false)}>
        Cancel
      </Button>
      {#if selectedApplication?.currentStatus !== ApplicationStatuses.Publication}
        <Button
          class={primaryButton}
          disabled={!canContinue}
          on:click={() => (treatConfirmationDialog = true)}
        >
          Continue
        </Button>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={treatConfirmationDialog}>
  <Dialog.Content class="{dialogClass} max-w-md">
    <Dialog.Header class="px-6 pb-4 pt-6">
      <Dialog.Title>Confirm status change</Dialog.Title>
      <Dialog.Description>
        This action will update the application status.
      </Dialog.Description>
    </Dialog.Header>

    <div class="px-6">
      <div class="space-y-2 rounded-lg bg-muted/60 px-4 py-3">
        <p class="text-sm text-muted-foreground">Update the status to</p>
        {#if selectedStatus !== null}
          <AppStatusTag value={selectedStatus} />
        {/if}
      </div>
    </div>

    <div class="flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end">
      <Button
        variant="ghost"
        disabled={isSaving}
        on:click={() => (treatConfirmationDialog = false)}
      >
        Cancel
      </Button>
      <Button class={primaryButton} disabled={isSaving} on:click={saveNewStatus}>
        {#if isSaving}
          <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
          Saving…
        {:else}
          Confirm
        {/if}
      </Button>
    </div>
  </Dialog.Content>
</Dialog.Root>

<AppShell>
  <!-- 64px is the navbar height the shell positions the side menu against. -->
  <div class="flex min-h-[calc(100dvh-64px)] flex-col bg-muted">
    {#if isDataLoading}
      <div
        class="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-10 pt-4 motion-safe:animate-pulse sm:px-6"
        role="status"
        aria-label="Loading file"
      >
        <div class="h-4 w-14 rounded bg-slate-200"></div>
        <div class="mt-6 h-8 w-64 max-w-full rounded bg-slate-200"></div>
        <div class="mt-3 h-4 w-96 max-w-full rounded bg-slate-200"></div>
        <div class="mt-8 h-11 w-80 max-w-full rounded-xl bg-background"></div>
        <div class="mt-4 space-y-4">
          <div class="h-40 rounded-xl bg-background"></div>
          <div class="h-56 rounded-xl bg-background"></div>
          <div class="h-40 rounded-xl bg-background"></div>
        </div>
      </div>
    {:else if loadFailed}
      <div
        class="mx-auto flex w-full max-w-[1400px] flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6"
      >
        <p class="text-sm font-medium text-foreground">
          This file could not be loaded
        </p>
        <p class="mt-1 text-sm text-muted-foreground">
          Check the link, or try again in a moment.
        </p>
        <div class="mt-5 flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            class={surfaceButton}
            on:click={() => window.history.back()}
          >
            Back
          </Button>
          <Button
            size="sm"
            class={primaryButton}
            on:click={() => loadData(requestedId ?? null)}
          >
            Try again
          </Button>
        </div>
      </div>
    {:else}
      <div
        class="reveal-fade mx-auto w-full max-w-[1400px] flex-1 px-4 pb-10 pt-4 sm:px-6"
      >
        <slot />
      </div>

      <div
        class="sticky bottom-0 z-20 bg-background/95 shadow-[0_-12px_24px_-20px_rgba(15,23,42,0.35)] backdrop-blur"
      >
        <div
          class="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-2 px-4 py-3 sm:px-6"
        >
          <Button variant="secondary" size="sm" on:click={gotoPrevious}>
            <ChevronLeft class="mr-1 h-4 w-4" />
            Previous
          </Button>

          <div class="flex flex-wrap items-center justify-center gap-2">
            {#if isStaff}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild let:builder>
                  <Button
                    builders={[builder]}
                    size="sm"
                    class={primaryButton}
                    disabled={treatOptions.length === 0}
                  >
                    Treat Applications
                    <ChevronDown class="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content class="border-0 shadow-lg">
                  {#each treatOptions as option}
                    <DropdownMenu.Item
                      on:click={() => treatApplication(option.application)}
                    >
                      {option.label}
                    </DropdownMenu.Item>
                  {/each}
                </DropdownMenu.Content>
              </DropdownMenu.Root>
            {/if}
            {#if canUpdateRecord}
              <Button variant="secondary" size="sm" on:click={updateApplication}>
                Update Record
              </Button>
            {/if}
          </div>

          <Button variant="secondary" size="sm" on:click={gotoNext}>
            Next
            <ChevronRight class="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    {/if}
  </div>
</AppShell>
