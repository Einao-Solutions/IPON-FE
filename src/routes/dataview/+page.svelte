<script lang="ts">
  import ArrowLeft from "lucide-svelte/icons/arrow-left";
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import LoaderCircle from "lucide-svelte/icons/loader-circle";
  import Printer from "lucide-svelte/icons/printer";
  import { toast } from "svelte-sonner";
  import { goto } from "$app/navigation";
  import AppStatusTag from "$lib/components/ui/ApplicationStatusTag/AppStatusTag.svelte";
  import { Button } from "$lib/components/ui/button";
  import * as Dialog from "$lib/components/ui/dialog";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
  import * as Tabs from "$lib/components/ui/tabs";
  import { mapStatusToString } from "$lib/designutils";
  import {
    type ApplicationLetters,
    ApplicationStatuses,
    baseURL,
    FilingType,
    UserRoles,
  } from "$lib/helpers";
  import { applicationData, loggedInToken, loggedInUser } from "$lib/store";
  import { getResumePaymentUrl } from "$lib/utils/applicationPayment";
  import { authFetch } from "$lib/utils/authFetch";
  import { LETTER_GENERIC_MESSAGE, openLetter } from "$lib/utils/openLetter";
  import {
    fileTypeToString,
    mapDateToStringNoDate,
  } from "../home/components/dashboardutils";
  import DocumentModule from "../home/dashboard/components/DocumentModule.svelte";
  import ApplicationsHistory from "./ApplicationsHistory.svelte";
  import DesignView from "./DesignView.svelte";
  import OppositionHistory from "./OppositionHistory.svelte";
  import PatentView from "./PatentView.svelte";
  import TradeMarkView from "./TradeMarkView.svelte";

  // The page sits on the muted app background, so its own buttons are white.
  const surfaceButton = "bg-background text-foreground hover:bg-background/60";
  const primaryButton = "bg-green-700 text-white hover:bg-green-800";
  const tabClass =
    "rounded-lg px-4 py-2 data-[state=active]:bg-green-800 data-[state=active]:text-white data-[state=active]:shadow-none";
  const dialogClass = "border-0 sm:rounded-xl";

  $: fileData = $applicationData;
  $: userRoles = $loggedInUser?.userRoles ?? [];
  $: hasDefaultCorrespondence =
    ($loggedInUser as any)?.defaultCorrespondence !== undefined;
  $: rtmNumber = (fileData as any)?.rtmNumber;
  $: title =
    fileData?.type === FilingType.Patent
      ? fileData.titleOfInvention
      : fileData?.type === FilingType.Design
        ? fileData.titleOfDesign
        : fileData?.titleOfTradeMark;
  $: applications = fileData?.applicationHistory ?? [];
  $: oppositions = fileData?.oppositions ?? [];
  $: awaitingNewPayment =
    applications.find((item) => item.applicationType === 0)?.currentStatus ===
    ApplicationStatuses.AwaitingPayment;
  $: canPayForCertificate =
    fileData?.fileStatus === ApplicationStatuses.AwaitingCertification;
  $: canChangeOwnership = userRoles.includes(UserRoles.Tech);
  $: canChangeFileStatus = userRoles.includes(UserRoles.SuperAdmin);

  async function newApplicationPayment() {
    try {
      const application = applications.find(
        (item) =>
          item.applicationType === 0 &&
          item.currentStatus === ApplicationStatuses.AwaitingPayment,
      );
      if (!application || !fileData)
        throw new Error("No pending application payment was found.");
      await goto(
        getResumePaymentUrl({
          id: application.id,
          status: application.currentStatus,
          paymentId: application.paymentId,
          applicationType: application.applicationType,
          fileId: fileData.id,
        }),
      );
    } catch (error) {
      console.error("Failed to resume new application payment", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not start payment. Please try again.",
      );
    }
  }

  // Ownership
  let ownershipForm: any = null;
  let ownershipData = {};
  let showOwnership = false;

  async function showOwnershipForm() {
    if (!ownershipForm) {
      ownershipForm = (await import("./Components/OwnershipForm.svelte"))
        .default;
    }
    ownershipData = {
      closed: () => (showOwnership = false),
      requiredData: {
        fileId: fileData?.id,
        oldCorrespondence: fileData?.correspondence,
        oldId: fileData?.creatorAccount,
      },
    };
    showOwnership = true;
  }

  // Missing correspondence details
  let showCorrespondenceRequest = false;
  let updatingCorrespondence: "this" | "all" | null = null;

  async function updateCorrespondence(scope: "this" | "all") {
    updatingCorrespondence = scope;
    const query =
      scope === "this"
        ? `UpdateCorThis?id=${fileData?.id}&userId=${$loggedInUser?.creatorId}`
        : `UpdateCorAll?id=${fileData?.id}&userId=${$loggedInUser?.creatorId}&creatorAccount=${fileData?.creatorAccount}`;
    try {
      const response = await authFetch(`${baseURL}/api/files/${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) throw new Error("Correspondence update failed");
      applicationData.set(await response.json());
      toast.success("Successfully updated the correspondence information", {
        position: "top-right",
      });
    } catch (error) {
      console.error("Failed to update correspondence", error);
      toast.error("Failed to update the correspondence information", {
        position: "top-right",
      });
    } finally {
      showCorrespondenceRequest = false;
      updatingCorrespondence = null;
    }
  }

  // Certificate payment
  let showCertificate = false;

  async function payForCertificate() {
    const history0 = fileData?.applicationHistory?.[0];
    if (!history0) {
      toast.error("No application history available for certificate payment", {
        position: "top-right",
      });
      return;
    }
    showCertificate = true;
    try {
      if (history0.certificatePaymentId !== null) {
        const response = await authFetch(
          `${baseURL}/api/files/CertificatePayment?id=${fileData?.fileId}`,
        );
        if (!response.ok) throw new Error("Certificate payment request failed");
        const result = await response.json();
        sessionStorage.setItem("fileId", result.fileId);
        sessionStorage.setItem("name", result.name);
        sessionStorage.setItem("rrr", result.rrr);
        await goto(
          `/payment?type=tradecertificate&amount=${result.total}&paymentId=${result.rrr}&fileId=${result.fileId}&name=${result.name}`,
        );
      } else {
        // certificatePaymentId is null here, so there is no RRR to look up an amount for.
        await goto(
          `/payment?type=tradecertificate&amount=0&paymentId=${history0.certificatePaymentId}&fileId=${fileData?.id}&title=${fileData?.titleOfTradeMark}`,
        );
      }
    } catch (error) {
      console.error("Failed to start certificate payment", error);
      showCertificate = false;
      toast.error(
        "Could not start the certificate payment. Please try again.",
        {
          position: "top-right",
        },
      );
    }
  }

  // Print documents
  let showGetDocumentsDialog = false;
  let getDocFileNumber = "";
  let getDocPaymentId = "";
  let getDocLoading = false;
  let getDocError: string | null = null;
  let getDocResult: any = null;
  let documents: any[] = [];
  let appId = "";

  async function generateLetter(
    fileId: string,
    letterType: ApplicationLetters,
    applicationId: string,
  ) {
    try {
      await openLetter({ fileId, letterType, applicationId });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : LETTER_GENERIC_MESSAGE,
      );
    }
  }

  async function getDocuments() {
    getDocError = null;
    getDocResult = null;
    getDocLoading = true;

    try {
      const res = await authFetch(
        `${baseURL}/api/letters/GetDocuments?fileId=${getDocFileNumber}&paymentId=${getDocPaymentId}`,
      );
      if (!res.ok) throw new Error("Failed to fetch documents");

      const json = await res.json();
      getDocResult = json;

      if (Array.isArray(json.documents)) {
        documents = json.documents;
        appId = json.applicationId;
      } else {
        documents = [];
      }
    } catch (err: any) {
      getDocError = err.message ?? "An error occurred";
    } finally {
      getDocLoading = false;
    }
  }

  function resetGetDocumentsDialog() {
    showGetDocumentsDialog = false;
    getDocFileNumber = "";
    getDocPaymentId = "";
    getDocLoading = false;
    getDocError = null;
    getDocResult = null;
    documents = [];
  }

  // Change file status
  const statusNames = Object.keys(ApplicationStatuses).filter((key) =>
    isNaN(Number(key)),
  );
  let showStatusForm = false;
  let statusStep: "form" | "confirm" | "done" = "form";
  let newStatus: string | null = null;
  let statusReason = "";
  let isChangingStatus = false;

  function statusLabel(name: string | null): string {
    if (!name) return "";
    const value = ApplicationStatuses[name as keyof typeof ApplicationStatuses];
    return mapStatusToString(value) || name;
  }

  function resetStatusForm() {
    statusStep = "form";
    newStatus = null;
    statusReason = "";
  }

  async function confirmStatusChange() {
    isChangingStatus = true;
    try {
      const result = await fetch(`${baseURL}/api/admin/ChangeStatus`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${$loggedInToken}`,
        },
        body: JSON.stringify({
          newStatus,
          userId: $loggedInUser?.id,
          fileId: fileData?.fileId,
          reason: statusReason,
          attachment: null,
        }),
      });
      if (!result.ok) throw new Error("Status change failed");
      toast.success("Status changed successfully", { position: "top-right" });
      statusStep = "done";
    } catch (error) {
      console.error("Failed to change file status", error);
      toast.error("Failed to change status", { position: "top-right" });
    } finally {
      isChangingStatus = false;
    }
  }
</script>

{#if showOwnership}
  <svelte:component this={ownershipForm} {...ownershipData} />
{/if}

<Dialog.Root bind:open={showCorrespondenceRequest}>
  <Dialog.Content class={dialogClass}>
    <Dialog.Header>
      <Dialog.Title>Missing information</Dialog.Title>
      <Dialog.Description>
        {#if hasDefaultCorrespondence}
          This application has some details missing in the correspondence
          section. They are needed to generate and validate payments. Your
          default correspondence, set in your profile, can fill them in for this
          application only or for all your applications with missing details.
        {:else}
          This application has some details missing in the correspondence
          section. Please update your default correspondence in the profile
          section.
        {/if}
      </Dialog.Description>
    </Dialog.Header>
    {#if hasDefaultCorrespondence}
      <div class="flex flex-col gap-2">
        <Button
          class={primaryButton}
          disabled={updatingCorrespondence !== null}
          on:click={() => updateCorrespondence("this")}
        >
          {#if updatingCorrespondence === "this"}
            <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
          {/if}
          Update for this application only
        </Button>
        <Button
          variant="secondary"
          disabled={updatingCorrespondence !== null}
          on:click={() => updateCorrespondence("all")}
        >
          {#if updatingCorrespondence === "all"}
            <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
          {/if}
          Update for all applications with missing details
        </Button>
        <Button
          variant="ghost"
          disabled={updatingCorrespondence !== null}
          on:click={() => (showCorrespondenceRequest = false)}
        >
          Cancel
        </Button>
      </div>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={showCertificate}>
  <Dialog.Content class={dialogClass}>
    <Dialog.Header>
      <Dialog.Title>Certificate payment</Dialog.Title>
      <Dialog.Description>Generating payment information</Dialog.Description>
    </Dialog.Header>
    <div class="flex justify-center py-10" role="status" aria-label="Loading">
      <LoaderCircle class="h-6 w-6 text-green-700 motion-safe:animate-spin" />
    </div>
  </Dialog.Content>
</Dialog.Root>

<Dialog.Root
  bind:open={showStatusForm}
  onOpenChange={(isOpen) => {
    if (!isOpen) resetStatusForm();
  }}
>
  <Dialog.Content class={dialogClass}>
    <Dialog.Header>
      <Dialog.Title>Change file status</Dialog.Title>
      <Dialog.Description>
        Select a new status and provide a reason
      </Dialog.Description>
    </Dialog.Header>

    {#if statusStep === "form"}
      <div class="space-y-4">
        <div class="space-y-2">
          <p class="text-sm font-medium text-foreground" id="new-status-label">
            New status
          </p>
          <div
            class="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto"
            role="group"
            aria-labelledby="new-status-label"
          >
            {#each statusNames as status}
              <button
                type="button"
                class="rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-green-700/40 {newStatus ===
                status
                  ? 'bg-green-800 text-white'
                  : 'bg-muted text-foreground hover:bg-foreground/10'}"
                aria-pressed={newStatus === status}
                on:click={() => (newStatus = status)}
              >
                {statusLabel(status)}
              </button>
            {/each}
          </div>
        </div>
        <div class="space-y-2">
          <label
            class="text-sm font-medium text-foreground"
            for="file-status-reason"
          >
            Reason
          </label>
          <textarea
            id="file-status-reason"
            class="h-28 w-full resize-none rounded-lg border-0 bg-muted px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40"
            placeholder="Enter reason..."
            bind:value={statusReason}
          ></textarea>
        </div>
      </div>
      <Dialog.Footer class="gap-2 sm:space-x-0">
        <Button variant="ghost" on:click={() => (showStatusForm = false)}>
          Cancel
        </Button>
        <Button
          class={primaryButton}
          disabled={!newStatus || !statusReason.trim()}
          on:click={() => (statusStep = "confirm")}
        >
          Next
        </Button>
      </Dialog.Footer>
    {:else if statusStep === "confirm"}
      <p class="text-sm text-foreground">
        Are you sure you want to change the status to
        <span class="rounded-md bg-muted px-1.5 py-1 text-xs font-semibold">
          {statusLabel(newStatus)}
        </span>
        ?
      </p>
      <Dialog.Footer class="gap-2 sm:space-x-0">
        <Button
          variant="ghost"
          disabled={isChangingStatus}
          on:click={() => (statusStep = "form")}
        >
          Back
        </Button>
        <Button
          class={primaryButton}
          disabled={isChangingStatus}
          on:click={confirmStatusChange}
        >
          {#if isChangingStatus}
            <LoaderCircle class="mr-2 h-4 w-4 motion-safe:animate-spin" />
          {/if}
          Confirm
        </Button>
      </Dialog.Footer>
    {:else}
      <p class="text-sm font-medium text-green-800">
        Status updated successfully.
      </p>
      <Dialog.Footer>
        <Button class={primaryButton} on:click={() => (showStatusForm = false)}>
          Done
        </Button>
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<DocumentModule
  bind:showDialog={showGetDocumentsDialog}
  bind:getDocFileNumber
  bind:getDocPaymentId
  bind:getDocLoading
  bind:getDocError
  bind:getDocResult
  bind:documents
  bind:appId
  {generateLetter}
  {getDocuments}
  onClose={resetGetDocumentsDialog}
/>

{#if fileData}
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

    <div
      class="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-4"
    >
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2"></div>
        {#if title}
          <h1
            class="mt-3 break-words text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            {title}
          </h1>
        {/if}
        {#if fileData.fileId}
          <p
            class="mt-1.5 line-clamp-2 max-w-3xl text-base font-semibold text-foreground"
          >
            {fileData.fileId}
          </p>
        {/if}
        <dl class="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div class="flex gap-1.5">
            <dt class="text-muted-foreground">Filing Date:</dt>
            <dd class="font-medium text-foreground">
              {mapDateToStringNoDate(
                fileData.filingDate ?? fileData.dateCreated,
              )}
            </dd>
          </div>
          <div class="flex gap-1.5">
            <dt class="text-muted-foreground">File Status:</dt>
            <AppStatusTag value={fileData.fileStatus ?? undefined} />
          </div>
          <div class="flex gap-1.5">
            <dt class="text-muted-foreground">File Type:</dt>
            <span
              class="rounded-md bg-background px-1.5 py-1 text-xs font-semibold text-foreground"
            >
              {fileTypeToString(fileData.type ?? 0)}
            </span>
          </div>

          {#if rtmNumber}
            <div class="flex gap-1.5">
              <dt class="text-foreground">RTM:</dt>
              <dd class="font-bold text-foreground">{rtmNumber}</dd>
            </div>
          {/if}
        </dl>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        {#if awaitingNewPayment}
          <Button
            size="sm"
            class={primaryButton}
            on:click={newApplicationPayment}
          >
            Make payment
          </Button>
        {/if}
        <Button
          variant="ghost"
          size="sm"
          class={surfaceButton}
          on:click={() => {
            getDocFileNumber = fileData?.fileId ?? "";
            showGetDocumentsDialog = true;
          }}
        >
          <Printer class="mr-2 h-4 w-4" />
          Print documents
        </Button>
        {#if canPayForCertificate || canChangeOwnership || canChangeFileStatus}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild let:builder>
              <Button
                builders={[builder]}
                variant="ghost"
                size="sm"
                class={surfaceButton}
              >
                More actions
                <ChevronDown class="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end" class="border-0 shadow-lg">
              {#if canPayForCertificate}
                <DropdownMenu.Item on:click={payForCertificate}>
                  Pay for certificate
                </DropdownMenu.Item>
              {/if}
              {#if canChangeOwnership}
                <DropdownMenu.Item on:click={showOwnershipForm}>
                  Change ownership
                </DropdownMenu.Item>
              {/if}
              {#if canChangeFileStatus}
                <DropdownMenu.Item on:click={() => (showStatusForm = true)}>
                  Change file status
                </DropdownMenu.Item>
              {/if}
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        {/if}
      </div>
    </div>
  </header>

  <Tabs.Root value="data">
    <div class="overflow-x-auto">
      <Tabs.List class="h-auto gap-1 rounded-xl bg-background p-1">
        <Tabs.Trigger value="data" class={tabClass}>Data View</Tabs.Trigger>
        <Tabs.Trigger value="applications" class={tabClass}>
          Application History
        </Tabs.Trigger>
        {#if oppositions.length > 0}
          <Tabs.Trigger value="oppositions" class={tabClass}>
            Oppositions
          </Tabs.Trigger>
        {/if}
      </Tabs.List>
    </div>
    <Tabs.Content value="data" class="mt-4">
      {#if fileData.type === FilingType.Patent}
        <PatentView />
      {:else if fileData.type === FilingType.Design}
        <DesignView />
      {:else if fileData.type === FilingType.Trademark}
        <TradeMarkView />
      {/if}
    </Tabs.Content>
    <Tabs.Content value="applications" class="mt-4">
      <ApplicationsHistory
        allApplications={applications}
        {fileData}
        showMissingDetailsForm={() => (showCorrespondenceRequest = true)}
      />
    </Tabs.Content>
    <Tabs.Content value="oppositions" class="mt-4">
      <OppositionHistory allOppositions={oppositions} {fileData} />
    </Tabs.Content>
  </Tabs.Root>
{/if}
