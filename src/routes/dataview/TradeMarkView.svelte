<script lang="ts">
  import ExternalLink from "lucide-svelte/icons/external-link";
  import { Button } from "$lib/components/ui/button";
  import { baseURL } from "$lib/helpers";
  import { applicationData } from "$lib/store";
  import AttachmentList from "./Components/AttachmentList.svelte";
  import DetailField from "./Components/DetailField.svelte";
  import DetailSection from "./Components/DetailSection.svelte";
  import PartyTable from "./Components/PartyTable.svelte";

  const logoTypes = ["Device", "Word Mark", "Word and Device"];
  const markTypes = ["Local", "Foreign"];

  $: data = $applicationData;
  $: specification =
    data?.additionalDescription || data?.trademarkSpecification;
  // A file can list the same attachment more than once; the latest one wins.
  $: attachments = [
    ...new Map(
      (data?.attachments ?? []).map((attachment) => [
        attachment.name,
        attachment,
      ]),
    ).values(),
  ];
  $: representation = attachments.find(
    (attachment) => attachment.name === "representation",
  );
  $: representationUrls = [
    ...new Set([representation?.url ?? []].flat().map(resolveAttachmentUrl)),
  ];
  $: otherAttachments = attachments.filter(
    (attachment) => attachment !== representation,
  );

  // Representations that the browser could not show as an image, e.g. a PDF.
  let unpreviewable: string[] = [];

  function resolveAttachmentUrl(url: string): string {
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith("/")) return `${baseURL}${url}`;
    return `${baseURL}/api/files/GetAttachment?fileId=${encodeURIComponent(url)}`;
  }
</script>

<div class="space-y-4">
  <DetailSection title="Trademark">
    <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      <div class="sm:col-span-2 lg:col-span-3">
        <DetailField label="Title" value={data?.titleOfTradeMark} />
      </div>
      <DetailField
        label="Class"
        value={data?.trademarkClass != null
          ? `Class ${data.trademarkClass}`
          : null}
      />
      <DetailField
        label="Type"
        value={data?.trademarkType != null
          ? markTypes[data.trademarkType]
          : null}
      />
      <DetailField
        label="Logo description"
        value={data?.trademarkLogo != null
          ? logoTypes[data.trademarkLogo]
          : null}
      />
      <div class="sm:col-span-2 lg:col-span-3">
        <DetailField
          label="Class description"
          value={data?.trademarkClassDescription}
        />
      </div>
      {#if specification}
        <div class="sm:col-span-2 lg:col-span-3">
          <DetailField
            label="Specification of goods (additional description)"
            value={specification}
          />
        </div>
      {/if}
      <div class="sm:col-span-2 lg:col-span-3">
        <DetailField label="Disclaimer" value={data?.trademarkDisclaimer} />
      </div>
    </dl>
  </DetailSection>

  <DetailSection title="Applicants">
    <PartyTable people={data?.applicants} emptyText="No applicants added" />
  </DetailSection>

  <DetailSection title="Correspondence">
    <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      <DetailField label="Name" value={data?.correspondence?.name} />
      <DetailField label="Phone" value={data?.correspondence?.phone} />
      <DetailField label="Email" value={data?.correspondence?.email} />
      <DetailField label="State" value={data?.correspondence?.state} />
      <div class="sm:col-span-2">
        <DetailField label="Address" value={data?.correspondence?.address} />
      </div>
    </dl>
  </DetailSection>

  <div class="grid gap-4 lg:grid-cols-2">
    <DetailSection title="Representation">
      {#if representationUrls.length}
        <div class="flex flex-wrap gap-3">
          {#each representationUrls as url (url)}
            {#if unpreviewable.includes(url)}
              <div
                class="flex h-64 flex-1 basis-48 flex-col items-center justify-center gap-3 rounded-lg bg-muted/50 p-4 text-center"
              >
                <p class="text-sm text-muted-foreground">
                  This file can't be previewed here.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  class="gap-1.5 text-green-800 hover:bg-green-100 hover:text-green-900"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink class="h-4 w-4" />
                  Open representation
                </Button>
              </div>
            {:else}
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open the trademark representation in a new tab"
                class="flex h-64 flex-1 basis-48 items-center justify-center rounded-lg bg-muted/50 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700/40"
              >
                <img
                  src={url}
                  alt="Trademark representation"
                  class="max-h-full max-w-full object-contain"
                  on:error={() => (unpreviewable = [...unpreviewable, url])}
                />
              </a>
            {/if}
          {/each}
        </div>
      {:else}
        <p class="text-sm text-muted-foreground">No representation uploaded</p>
      {/if}
    </DetailSection>

    <DetailSection title="Other attachments">
      <AttachmentList
        attachments={otherAttachments}
        resolveUrl={resolveAttachmentUrl}
        emptyText="No other attachments"
      />
    </DetailSection>
  </div>

  {#if data?.registeredUsers?.length}
    <DetailSection title="Registered users">
      <PartyTable people={data.registeredUsers} showLocation={false} />
    </DetailSection>
  {/if}
</div>
