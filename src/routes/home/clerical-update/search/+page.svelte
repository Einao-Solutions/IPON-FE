<script lang="ts">
  import Icon from "@iconify/svelte";
  import { onMount } from "svelte";
  import { loggedInUser } from "$lib/store";
  import { parseLoggedInUser } from "../../../dataview/datahelpers";
  import { goto } from "$app/navigation";
  import * as Table from "$lib/components/ui/table/index";
  import {
    ApplicationStatuses,
    baseURL,
    ClericalUpdateTypes,
    FileTypes,
    PatentTypes,
    type CorrespondenceType,
  } from "$lib/helpers";
  import { toast } from "svelte-sonner";
  import { authFetch } from "$lib/utils/authFetch";

  interface SearchResult {
    titleOfTradeMark: string;
    tradeMarkClass: string | null;
    trademarkType: number;
    fileApplicant: string | null;
    filingDate: string;
    tradeMarkLogo: string | null;
    fileId: string | null;
    fileStatus: ApplicationStatuses | null;
    applicantEmail: string | null;
    applicantPhone: string | null;
    fileTypes: FileTypes;
    correspondence: CorrespondenceType | undefined;
    disclaimer: string | null;
    titleOfInvention: string;
    patentType: PatentTypes | null;
    fileOrigin: string | null;
    titleOfDesign: string | null;
  }

  interface UpdateOption {
    value: string;
    label: string;
    type: ClericalUpdateTypes;
  }

  let results: SearchResult[] = [];
  let isLoading = true;
  let error: string | null = null;
  let searchParams: {
    query: string;
    classId?: number;
    fileType: string;
  } | null = null;
  let filteredResults: SearchResult[] = [];
  let pendingUpdate: { result: SearchResult } | null = null;
  $: resultFileType = filteredResults[0]?.fileTypes;

  onMount(async () => {
    try {
      const storedParams = sessionStorage.getItem("searchParams");
      searchParams = storedParams ? JSON.parse(storedParams) : null;
      if (!$loggedInUser) {
        const user = parseLoggedInUser(document.cookie);
        if (!user) {
          await goto("/auth");
        } else {
          loggedInUser.set(user);
        }
      }
      if (searchParams) {
        const response = await authFetch(
          `${baseURL}/api/files/GetFileByFileNumber?fileNumber=${searchParams.query}`,
        );
        if (response.ok) {
          results = await response.json();
        } else {
          error = "Failed to fetch search results";
        }

        filteredResults = results.filter(
          (result) =>
            (result.fileTypes === FileTypes.Trademark &&
              result.fileStatus !== null &&
              [3, 4, 6, 7].includes(result.fileStatus)) ||
            (result.fileTypes === FileTypes.Patent &&
              result.fileStatus !== null &&
              [3, 4, 6, 7].includes(result.fileStatus)) ||
            (result.fileTypes === FileTypes.Design &&
              result.fileStatus !== null &&
              [3, 4, 6, 7].includes(result.fileStatus)),
        );
      } else {
        error = "Search parameters are missing";
      }
    } catch (err) {
      console.error("Error fetching search results:", err);
      error = "An error occurred while fetching search results";
    } finally {
      isLoading = false;
    }
  });

  function goBack() {
    window.history.back();
  }

  function isForeignPatentFile(result: SearchResult): boolean {
    const origin = result.fileOrigin?.trim() ?? "";
    return origin === "Foreign" || origin.toLowerCase().startsWith("f");
  }

  function getUpdateOptions(result: SearchResult): UpdateOption[] {
    const applicantOptions: UpdateOption[] = [
      { value: "update-name", label: "Update Applicant Name", type: ClericalUpdateTypes.ApplicantName },
      { value: "update-address", label: "Update Applicant Address", type: ClericalUpdateTypes.ApplicantAddress },
    ];

    if (result.fileTypes === FileTypes.Trademark) {
      return [
        ...applicantOptions,
        { value: "update-title", label: "Update Title/Representation", type: ClericalUpdateTypes.FileTitle },
        { value: "update-class", label: "Update Class/Description/Disclaimer", type: ClericalUpdateTypes.FileClass },
        { value: "update-correspondence", label: "Update Correspondence/Attachments", type: ClericalUpdateTypes.CorrespondenceInformation },
        { value: "update-trademark-type", label: "Update Trademark Type", type: ClericalUpdateTypes.TrademarkType },
      ];
    }
    if (result.fileTypes === FileTypes.Patent) {
      return [
        ...applicantOptions,
        { value: "update-title", label: `Update Abstract/Application Type/Title Of Invention${isForeignPatentFile(result) ? "/Patent Type" : ""}`, type: ClericalUpdateTypes.FileTitle },
        { value: "addorremove-applicant", label: "Add/Remove Applicant", type: ClericalUpdateTypes.AddApplicant },
        { value: "edit-inventors", label: "Update Inventors", type: ClericalUpdateTypes.EditInventors },
        { value: "priorityinfo", label: "Update Priority Information", type: ClericalUpdateTypes.PriorityInfo },
        { value: "correspondence", label: "Update Correspondence", type: ClericalUpdateTypes.CorrespondenceInformation },
      ];
    }
    return [
      ...applicantOptions,
      { value: "design-info", label: "Update Design Information", type: ClericalUpdateTypes.DesignInformation },
      { value: "creator-info", label: "Update Creator Information", type: ClericalUpdateTypes.CreatorInformation },
      { value: "correspondence", label: "Update Correspondence Information", type: ClericalUpdateTypes.CorrespondenceInformation },
      { value: "design-att", label: "Update Design Attachments", type: ClericalUpdateTypes.DesignAttachments },
    ];
  }

  async function handleUpdateSelection(event: Event, result: SearchResult) {
    const select = event.currentTarget;
    if (!(select instanceof HTMLSelectElement) || !select.value || pendingUpdate) return;

    const option = getUpdateOptions(result).find((item) => item.value === select.value);
    if (!option || !result.fileId) {
      toast.error("Unable to open this update. The file or change type is missing.");
      select.value = "";
      return;
    }

    pendingUpdate = { result };
    const params = new URLSearchParams({
      fileId: result.fileId,
      fileType: String(result.fileTypes),
      updateType: String(option.type),
    });
    const isPatentForm = result.fileTypes === FileTypes.Patent &&
      (option.type === ClericalUpdateTypes.FileTitle || option.type === ClericalUpdateTypes.AddApplicant);
    if (isPatentForm && option.type === ClericalUpdateTypes.FileTitle) {
      params.set("isForeignPatent", String(isForeignPatentFile(result)));
    }

    try {
      await goto(`/home/clerical-update/${isPatentForm ? "patentclericalupdate" : "update"}/?${params}`);
    } catch (err) {
      console.error("Error opening clerical update:", err);
      toast.error("Unable to open the update form. Please try again.");
    } finally {
      pendingUpdate = null;
      select.value = "";
    }
  }
</script>

<div class="clerical-search">
  <div class="search-content">
    <header class="search-header">
      <button type="button" class="back-link" on:click={goBack} disabled={pendingUpdate !== null}>
        <Icon icon="mdi:arrow-left" class="h-4 w-4" />
        <span>Back</span>
      </button>
      <h1>Pre Registration Search Results</h1>
    </header>

    {#if searchParams}
      <div class="search-criteria">
        <h2>Search Criteria</h2>
        <div class="criteria-values">
          {#if searchParams.query}
            <div class="criterion">
              <span>File Number:</span>
              <span class="meta-chip">{searchParams.query}</span>
            </div>
          {/if}
          {#if searchParams.classId}
            <div class="criterion">
              <span>Class:</span>
              <span class="meta-chip">{searchParams.classId}</span>
            </div>
          {/if}
        </div>
      </div>
    {/if}

    {#if isLoading}
      <div class="state-panel" role="status">
        <span class="loading-spinner" aria-hidden="true"></span>
        <p>Loading search results...</p>
      </div>
    {:else if error}
      <div class="error-notice" role="alert">
        <Icon icon="mdi:alert-circle-outline" class="h-5 w-5 shrink-0" />
        <p>{error}</p>
      </div>
    {:else if filteredResults.length === 0}
      <div class="state-panel">
        <span class="empty-icon">
          <Icon icon="mdi:file-search-outline" class="h-7 w-7" />
        </span>
        <h2>No eligible files found</h2>
        <p>Check the file number and make sure its status allows clerical updates.</p>
        <div class="eligible-statuses" aria-label="Eligible file statuses">
          {#each ["Awaiting Search", "Awaiting Examiner", "Re-Conduct", "Formality Fail"] as status}
            <span>{status}</span>
          {/each}
        </div>
      </div>
    {:else}
      <div class="results-table">
        <Table.Root class="min-w-[1000px] table-fixed" aria-label="Clerical update search results">
          <Table.Header>
            <Table.Row class="bg-slate-50 hover:bg-slate-50">
              <Table.Head scope="col" class="w-12 text-xs">S/N</Table.Head>
              <Table.Head scope="col" class="w-40 text-xs">File Number</Table.Head>
              <Table.Head scope="col" class="w-44 text-xs">
                {#if resultFileType === FileTypes.Trademark}
                  Title of Trademark
                {:else if resultFileType === FileTypes.Patent}
                  Title of Invention
                {:else}
                  Title of Design
                {/if}
              </Table.Head>
              <Table.Head scope="col" class="w-40 text-xs">File Applicant</Table.Head>
              {#if resultFileType !== FileTypes.Design}
                <Table.Head scope="col" class="w-20 text-xs">
                  {resultFileType === FileTypes.Trademark ? "Class" : "Patent Type"}
                </Table.Head>
                <Table.Head scope="col" class="w-[120px] text-xs">
                  {resultFileType === FileTypes.Trademark ? "Representation" : "File Origin"}
                </Table.Head>
              {/if}
              <Table.Head scope="col" class="w-64 text-xs">Clerical Update</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {#each filteredResults as result, index}
              <Table.Row class="hover:bg-slate-50/60">
                <Table.Cell class="text-xs text-slate-500">{index + 1}</Table.Cell>
                <Table.Cell class="break-words text-xs font-medium text-slate-700">
                  {result.fileId ?? "Not provided"}
                </Table.Cell>
                <Table.Cell class="break-words text-xs text-slate-700">
                  {#if result.fileTypes === FileTypes.Trademark}
                    {result.titleOfTradeMark}
                  {:else if result.fileTypes === FileTypes.Patent}
                    {result.titleOfInvention}
                  {:else}
                    {result.titleOfDesign}
                  {/if}
                </Table.Cell>
                <Table.Cell class="break-words text-xs text-slate-700">
                  {result.fileApplicant ?? "Not provided"}
                </Table.Cell>
                {#if resultFileType !== FileTypes.Design}
                  <Table.Cell class="break-words text-xs text-slate-700">
                    {#if result.fileTypes === FileTypes.Trademark}
                      {result.tradeMarkClass ?? "Not provided"}
                    {:else if result.fileTypes === FileTypes.Patent}
                      {result.patentType ?? "Not provided"}
                    {/if}
                  </Table.Cell>
                  <Table.Cell class="break-words text-xs text-slate-700">
                    {#if result.fileTypes === FileTypes.Trademark}
                      {#if result.tradeMarkLogo !== null && Number(result.tradeMarkLogo) === 0}
                        Device
                      {:else if result.tradeMarkLogo !== null && Number(result.tradeMarkLogo) === 1}
                        Wordmark
                      {:else if result.tradeMarkLogo !== null && Number(result.tradeMarkLogo) === 2}
                        Word and Device
                      {:else}
                        Not provided
                      {/if}
                    {:else if result.fileTypes === FileTypes.Patent}
                      {result.fileOrigin ?? "Not provided"}
                    {/if}
                  </Table.Cell>
                {/if}
                <Table.Cell>
                  <label class="sr-only" for={`change-type-${index}`}>What would you like to change?</label>
                  <select
                    id={`change-type-${index}`}
                    class="change-select"
                    aria-busy={pendingUpdate?.result === result}
                    disabled={pendingUpdate !== null}
                    on:change={(event) => handleUpdateSelection(event, result)}
                  >
                    <option value="">Select change type</option>
                    {#each getUpdateOptions(result) as option}
                      <option value={option.value}>{option.label}</option>
                    {/each}
                  </select>
                  <div role="status" aria-live="polite" aria-atomic="true">
                    {#if pendingUpdate?.result === result}
                      <div class="opening-notice">
                        <span class="loading-spinner" aria-hidden="true"></span>
                        <span>Opening update form...</span>
                      </div>
                    {/if}
                  </div>
                </Table.Cell>
              </Table.Row>
            {/each}
          </Table.Body>
        </Table.Root>
        <p class="table-hint">Scroll sideways on smaller screens to view all columns.</p>
      </div>
    {/if}
  </div>
</div>

<style>
  .clerical-search { min-height: 100vh; padding: 32px; border-radius: 8px; background: #f8fafc; color: #1f2937; }
  .search-content { width: 100%; max-width: 1536px; margin: 0 auto; }
  .search-header { display: grid; grid-template-columns: 80px minmax(0, 1fr) 80px; align-items: center; gap: 16px; margin-bottom: 24px; }
  .back-link { display: inline-flex; min-height: 44px; flex-shrink: 0; align-items: center; gap: 8px; padding: 10px 14px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #4b5563; font-size: 13px; }
  .back-link:hover:not(:disabled) { background: #f0fdf4; color: #166534; }
  .back-link:disabled { opacity: 0.6; cursor: wait; }
  .search-header h1 { color: #202923; font-size: 18px; font-weight: 600; line-height: 1.5; text-align: center; }
  .search-criteria { margin-bottom: 20px; padding: 16px 20px; border: 1px solid #e2e8f0; border-radius: 6px; background: #fff; }
  .search-criteria h2 { margin-bottom: 10px; color: #64748b; font-size: 12px; font-weight: 500; }
  .criteria-values { display: flex; flex-wrap: wrap; gap: 12px 24px; }
  .criterion { display: flex; min-width: 0; flex-wrap: wrap; align-items: center; gap: 8px; color: #475569; font-size: 12px; }
  .meta-chip { display: inline-flex; max-width: 100%; align-items: center; gap: 6px; padding: 4px 8px; border: 1px solid #e2e8f0; border-radius: 4px; background: #fff; color: #475569; font-size: 11px; overflow-wrap: anywhere; }
  .results-table { min-width: 0; overflow: hidden; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; }
  .table-hint { display: none; padding: 10px 16px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 11px; }
  .change-select { width: 100%; min-width: 0; min-height: 44px; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; background: #fff; color: #1f2937; font-size: 13px; }
  .change-select:focus, .back-link:focus-visible { outline: 2px solid #166534; outline-offset: 2px; }
  .change-select:disabled { background: #f8fafc; color: #64748b; cursor: wait; }
  .opening-notice { display: flex; align-items: center; gap: 8px; margin-top: 10px; color: #166534; font-size: 12px; }
  .loading-spinner { display: inline-block; width: 20px; height: 20px; flex-shrink: 0; border: 2px solid #dcfce7; border-top-color: #166534; border-radius: 50%; animation: spin 0.8s linear infinite; }
  .state-panel { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 48px 24px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; text-align: center; }
  .state-panel h2 { font-size: 16px; font-weight: 600; }
  .state-panel p { max-width: 420px; color: #64748b; font-size: 13px; line-height: 1.6; }
  .empty-icon { display: flex; align-items: center; justify-content: center; width: 52px; height: 52px; margin-bottom: 4px; border-radius: 50%; background: #f8fafc; color: #64748b; }
  .eligible-statuses { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 8px; }
  .eligible-statuses span { padding: 5px 10px; border: 1px solid #e2e8f0; border-radius: 4px; color: #475569; font-size: 11px; }
  .error-notice { display: flex; align-items: flex-start; gap: 10px; padding: 14px; border: 1px solid #efd2ce; border-left: 3px solid #b42318; border-radius: 6px; background: #fdf6f5; color: #8f1d14; font-size: 13px; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 1365px) {
    .table-hint { display: block; }
  }
  @media (max-width: 639px) {
    .clerical-search { padding: 16px; }
    .search-header { grid-template-columns: 80px minmax(0, 1fr); gap: 12px; margin-bottom: 18px; }
    .search-header h1 { font-size: 16px; text-align: left; }
    .search-criteria { padding: 14px 16px; }
    .change-select { font-size: 16px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .loading-spinner { animation: none; }
  }
</style>
