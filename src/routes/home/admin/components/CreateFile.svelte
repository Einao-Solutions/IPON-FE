<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { fade } from "svelte/transition";
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Textarea } from "$lib/components/ui/textarea";
  import Icon from "@iconify/svelte";
  import * as Dialog from "$lib/components/ui/dialog";
  import { toast } from "svelte-sonner";
  import { ApplicationStatuses, FileTypes } from "$lib/helpers";
  import { MapTradeMarkClass } from "$lib/constants";
  import { mapStatusToString } from "$lib/designutils";
  import {
    buildCreateFilePayload,
    createFile,
    emptyCreateFileForm,
    validateCreateFileForm,
  } from "$lib/utils/createFileApi";
  import { roleErrorMessage } from "$lib/utils/userRolesApi";
  import FilePersonList from "./FilePersonList.svelte";

  export let open = false;

  const dispatch = createEventDispatcher<{
    close: void;
    created: { fileId: string };
  }>();

  let form = emptyCreateFileForm();
  let loading = false;
  let formError = "";

  const selectClass =
    "w-full h-10 px-3 text-sm rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-green-200 focus:border-green-400 disabled:cursor-not-allowed disabled:opacity-50";
  const sectionTitleClass =
    "text-xs font-semibold uppercase tracking-wide text-slate-500";

  const fileTypeOptions = [
    { value: FileTypes.Trademark, label: "Trademark" },
    { value: FileTypes.Patent, label: "Patent" },
    { value: FileTypes.Design, label: "Design" },
  ];

  const statusOptions = Object.values(ApplicationStatuses)
    .filter((value): value is ApplicationStatuses => typeof value === "number")
    .map((value) => ({
      value,
      label: mapStatusToString(value) || ApplicationStatuses[value],
    }));

  const trademarkClasses = Array.from({ length: 45 }, (_, i) => i + 1);

  $: trademarkClassDescription =
    form.trademarkClass === ""
      ? ""
      : MapTradeMarkClass(Number(form.trademarkClass));

  function reset() {
    form = emptyCreateFileForm();
    formError = "";
  }

  function handleClose() {
    if (loading) return;
    reset();
    open = false;
    dispatch("close");
  }

  async function handleSubmit() {
    formError = validateCreateFileForm(form) ?? "";
    if (formError) return;

    loading = true;
    try {
      const fileId = form.fileId.trim();
      await createFile(buildCreateFilePayload(form));
      toast.success(`File ${fileId} created`);
      dispatch("created", { fileId });
      reset();
      open = false;
    } catch (err) {
      formError = roleErrorMessage(err);
      toast.error("Failed to create file");
    } finally {
      loading = false;
    }
  }
</script>

<!-- The form is long, so a stray click outside it must not discard the entries. -->
<Dialog.Root
  bind:open
  closeOnOutsideClick={false}
  onOpenChange={(v) => (!v ? handleClose() : null)}
>
  <Dialog.Content class="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
    <Dialog.Header>
      <Dialog.Title class="flex items-center gap-2">
        <Icon
          icon="mdi:file-plus"
          width="1.5em"
          height="1.5em"
          class="text-green-800"
        />
        Create File
      </Dialog.Title>
      <Dialog.Description>
        Add a file record directly. Only the File ID is required, and it must
        not already be in use.
      </Dialog.Description>
    </Dialog.Header>

    <div class="space-y-6 py-4">
      <section class="space-y-3">
        <h3 class={sectionTitleClass}>File details</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <Label for="create-file-id">
              File ID <span class="text-red-500">*</span>
            </Label>
            <Input
              id="create-file-id"
              bind:value={form.fileId}
              placeholder="File number"
              disabled={loading}
            />
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-type">File type</Label>
            <select
              id="create-file-type"
              bind:value={form.type}
              disabled={loading}
              class={selectClass}
            >
              {#each fileTypeOptions as opt}
                <option value={opt.value}>{opt.label}</option>
              {/each}
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-status">File status</Label>
            <select
              id="create-file-status"
              bind:value={form.fileStatus}
              disabled={loading}
              class={selectClass}
            >
              {#each statusOptions as opt}
                <option value={opt.value}>{opt.label}</option>
              {/each}
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-creator">
              Creator account
              <span class="text-xs text-slate-400 font-normal">
                (account ID of the file's owner)
              </span>
            </Label>
            <Input
              id="create-file-creator"
              bind:value={form.creatorAccount}
              placeholder="Account ID"
              disabled={loading}
            />
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-filing-date">Filing date</Label>
            <Input
              id="create-file-filing-date"
              type="date"
              bind:value={form.filingDate}
              disabled={loading}
            />
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-origin">File origin</Label>
            <select
              id="create-file-origin"
              bind:value={form.fileOrigin}
              disabled={loading}
              class={selectClass}
            >
              <option value="">Not specified</option>
              <option value="Local">Local</option>
              <option value="Foreign">Foreign</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-country">Filing country</Label>
            <Input
              id="create-file-country"
              bind:value={form.filingCountry}
              placeholder="Filing country"
              disabled={loading}
            />
          </div>

          <div class="space-y-1.5">
            <Label for="create-file-rtm">RTM number</Label>
            <Input
              id="create-file-rtm"
              bind:value={form.rtmNumber}
              placeholder="Optional"
              disabled={loading}
            />
          </div>
        </div>
      </section>

      {#if form.type === FileTypes.Trademark}
        <section class="space-y-3">
          <h3 class={sectionTitleClass}>Trademark</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="create-file-tm-title">Title of trademark</Label>
              <Input
                id="create-file-tm-title"
                bind:value={form.titleOfTradeMark}
                disabled={loading}
              />
            </div>

            <div class="space-y-1.5">
              <Label for="create-file-tm-class">Class</Label>
              <select
                id="create-file-tm-class"
                bind:value={form.trademarkClass}
                disabled={loading}
                class={selectClass}
              >
                <option value="">Not specified</option>
                {#each trademarkClasses as classNumber}
                  <option value={classNumber}>Class {classNumber}</option>
                {/each}
              </select>
            </div>

            <div class="space-y-1.5">
              <Label for="create-file-tm-type">Trademark type</Label>
              <select
                id="create-file-tm-type"
                bind:value={form.trademarkType}
                disabled={loading}
                class={selectClass}
              >
                <option value="">Not specified</option>
                <option value={0}>Local</option>
                <option value={1}>Foreign</option>
              </select>
            </div>

            {#if trademarkClassDescription}
              <p class="sm:col-span-2 text-xs text-slate-500">
                {trademarkClassDescription}
              </p>
            {/if}

            <div class="space-y-1.5 sm:col-span-2">
              <Label for="create-file-tm-logo">Logo description</Label>
              <select
                id="create-file-tm-logo"
                bind:value={form.trademarkLogo}
                disabled={loading}
                class={selectClass}
              >
                <option value="">Not specified</option>
                <option value={0}>Device</option>
                <option value={1}>Word Mark</option>
                <option value={2}>Word and Device</option>
              </select>
            </div>

            <div class="space-y-1.5 sm:col-span-2">
              <Label for="create-file-tm-disclaimer">
                Claims and disclaimer
              </Label>
              <Textarea
                id="create-file-tm-disclaimer"
                bind:value={form.trademarkDisclaimer}
                rows={3}
                disabled={loading}
              />
            </div>
          </div>
        </section>
      {:else if form.type === FileTypes.Patent}
        <section class="space-y-3">
          <h3 class={sectionTitleClass}>Patent</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="create-file-patent-title">Title of invention</Label>
              <Input
                id="create-file-patent-title"
                bind:value={form.titleOfInvention}
                disabled={loading}
              />
            </div>

            <div class="space-y-1.5">
              <Label for="create-file-patent-type">Patent type</Label>
              <select
                id="create-file-patent-type"
                bind:value={form.patentType}
                disabled={loading}
                class={selectClass}
              >
                <option value="">Not specified</option>
                <option value={0}>Conventional</option>
                <option value={1}>Non-Conventional</option>
                <option value={2}>PCT</option>
              </select>
            </div>

            <div class="space-y-1.5">
              <Label for="create-file-patent-app-type">
                Patent application type
              </Label>
              <select
                id="create-file-patent-app-type"
                bind:value={form.patentApplicationType}
                disabled={loading}
                class={selectClass}
              >
                <option value="">Not specified</option>
                <option value={0}>Patent</option>
                <option value={1}>Business Method</option>
                <option value={2}>Utility Model</option>
              </select>
            </div>

            <div class="space-y-1.5 sm:col-span-2">
              <Label for="create-file-patent-abstract">Abstract</Label>
              <Textarea
                id="create-file-patent-abstract"
                bind:value={form.patentAbstract}
                rows={4}
                disabled={loading}
              />
            </div>
          </div>
        </section>
      {:else if form.type === FileTypes.Design}
        <section class="space-y-3">
          <h3 class={sectionTitleClass}>Design</h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <Label for="create-file-design-title">Title of design</Label>
              <Input
                id="create-file-design-title"
                bind:value={form.titleOfDesign}
                disabled={loading}
              />
            </div>

            <div class="space-y-1.5">
              <Label for="create-file-design-type">Design type</Label>
              <select
                id="create-file-design-type"
                bind:value={form.designType}
                disabled={loading}
                class={selectClass}
              >
                <option value="">Not specified</option>
                <option value={0}>Textile</option>
                <option value={1}>Non-Textile</option>
              </select>
            </div>

            <div class="space-y-1.5 sm:col-span-2">
              <Label for="create-file-design-novelty">
                Statement of novelty
              </Label>
              <Textarea
                id="create-file-design-novelty"
                bind:value={form.statementOfNovelty}
                rows={4}
                disabled={loading}
              />
            </div>
          </div>
        </section>
      {/if}

      <section class="space-y-3">
        <h3 class={sectionTitleClass}>Applicants</h3>
        <FilePersonList
          bind:people={form.applicants}
          label="Applicant"
          idPrefix="create-file-applicant"
          disabled={loading}
        />
      </section>

      {#if form.type === FileTypes.Patent}
        <section class="space-y-3">
          <h3 class={sectionTitleClass}>Inventors</h3>
          <FilePersonList
            bind:people={form.inventors}
            label="Inventor"
            idPrefix="create-file-inventor"
            disabled={loading}
          />
        </section>
      {:else if form.type === FileTypes.Design}
        <section class="space-y-3">
          <h3 class={sectionTitleClass}>Design creators</h3>
          <FilePersonList
            bind:people={form.designCreators}
            label="Creator"
            idPrefix="create-file-creator-person"
            disabled={loading}
          />
        </section>
      {/if}

      <section class="space-y-3">
        <h3 class={sectionTitleClass}>Correspondence</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="space-y-1.5">
            <Label for="create-file-corr-name">Name</Label>
            <Input
              id="create-file-corr-name"
              bind:value={form.correspondence.name}
              disabled={loading}
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-file-corr-email">Email</Label>
            <Input
              id="create-file-corr-email"
              type="email"
              bind:value={form.correspondence.email}
              disabled={loading}
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-file-corr-phone">Phone</Label>
            <Input
              id="create-file-corr-phone"
              bind:value={form.correspondence.phone}
              disabled={loading}
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-file-corr-state">State</Label>
            <Input
              id="create-file-corr-state"
              bind:value={form.correspondence.state}
              disabled={loading}
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-file-corr-nationality">Nationality</Label>
            <Input
              id="create-file-corr-nationality"
              bind:value={form.correspondence.nationality}
              disabled={loading}
            />
          </div>
          <div class="space-y-1.5">
            <Label for="create-file-corr-address">Address</Label>
            <Input
              id="create-file-corr-address"
              bind:value={form.correspondence.address}
              disabled={loading}
            />
          </div>
        </div>
      </section>

      <section class="space-y-1.5">
        <Label for="create-file-comment">Comment</Label>
        <Textarea
          id="create-file-comment"
          bind:value={form.comment}
          placeholder="Optional note about this file"
          rows={3}
          disabled={loading}
        />
      </section>

      {#if formError}
        <p
          class="text-sm text-red-600"
          role="alert"
          transition:fade={{ duration: 150 }}
        >
          {formError}
        </p>
      {/if}
    </div>

    <Dialog.Footer class="flex gap-2">
      <Button variant="outline" on:click={handleClose} disabled={loading}>
        Cancel
      </Button>
      <Button on:click={handleSubmit} disabled={loading}>
        {#if loading}
          <Icon
            icon="mdi:loading"
            width="1em"
            height="1em"
            class="animate-spin mr-2"
          />
        {/if}
        Create File
      </Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
