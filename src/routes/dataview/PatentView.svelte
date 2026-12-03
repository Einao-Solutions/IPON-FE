<script lang="ts">
  import * as Table from "$lib/components/ui/table";
  import { FormApplicationTypes, GetCountryImageLink } from "$lib/helpers";
  import { applicationData } from "$lib/store";
  import {
    mapPatentAppTypeToString,
    mapPatentTypeToString,
  } from "../home/components/dashboardutils";
  import { getApprovedRecordal } from "./datahelpers";
  import AttachmentList from "./Components/AttachmentList.svelte";
  import DetailField from "./Components/DetailField.svelte";
  import DetailSection from "./Components/DetailSection.svelte";
  import PartyTable from "./Components/PartyTable.svelte";
  import RecordalSection from "./Components/RecordalSection.svelte";

  const headClass =
    "h-10 whitespace-nowrap bg-muted/50 text-xs font-semibold uppercase tracking-wide first:rounded-l-lg last:rounded-r-lg";

  $: data = $applicationData;
  $: licenseInfo = getApprovedRecordal(
    data,
    FormApplicationTypes.License,
    "Patent License Recordal",
  );
  $: mortgageInfo = getApprovedRecordal(
    data,
    FormApplicationTypes.Mortgage,
    "Patent Mortgage Recordal",
  );
  // Only conventional (0) and PCT (2) patents claim priority.
  $: claimsPriority = data?.patentType === 0 || data?.patentType === 2;
  $: priorityGroups = [
    {
      title: "First priority",
      rows: data?.firstPriorityInfo ?? [],
      emptyText: "No first priority information added",
    },
    {
      title: "Additional priority",
      rows: data?.priorityInfo ?? [],
      emptyText: "No additional priority information added",
    },
  ];
</script>

<div class="space-y-4">
  <DetailSection title="Patent">
    <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <div class="sm:col-span-2">
        <DetailField label="Title of invention" value={data?.titleOfInvention} />
      </div>
      <DetailField
        label="Patent type"
        value={data?.patentType != null
          ? mapPatentTypeToString(data.patentType)
          : null}
      />
      <DetailField
        label="Application type"
        value={data?.patentApplicationType != null
          ? mapPatentAppTypeToString(data.patentApplicationType)
          : null}
      />
      <div class="sm:col-span-2">
        <DetailField label="Abstract" value={data?.patentAbstract} />
      </div>
    </dl>
  </DetailSection>

  <DetailSection title="Applicants">
    <PartyTable people={data?.applicants} emptyText="No applicants added" />
  </DetailSection>

  <DetailSection title="Inventors">
    <PartyTable people={data?.inventors} emptyText="No inventors added" />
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

  <RecordalSection kind="License" partyLabel="Licensee" info={licenseInfo} />
  <RecordalSection kind="Mortgage" partyLabel="Mortgagee" info={mortgageInfo} />

  {#if claimsPriority}
    {#each priorityGroups as group}
      <DetailSection title={group.title}>
        {#if group.rows.length}
          <Table.Root>
            <Table.Header class="[&_tr]:border-0">
              <Table.Row class="border-0 hover:bg-transparent">
                <Table.Head class="{headClass} w-12">#</Table.Head>
                <Table.Head class={headClass}>Number</Table.Head>
                <Table.Head class={headClass}>Country</Table.Head>
                <Table.Head class={headClass}>Date</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {#each group.rows as priority, i (i)}
                <Table.Row>
                  <Table.Cell class="py-3 tabular-nums text-muted-foreground">
                    {i + 1}
                  </Table.Cell>
                  <Table.Cell class="py-3 font-medium text-foreground">
                    {priority.number || "—"}
                  </Table.Cell>
                  <Table.Cell class="py-3">
                    <span class="flex items-center gap-2 whitespace-nowrap">
                      <img
                        src={GetCountryImageLink(priority.country)}
                        width="20"
                        height="15"
                        alt=""
                        loading="lazy"
                      />
                      {priority.country}
                    </span>
                  </Table.Cell>
                  <Table.Cell class="whitespace-nowrap py-3">
                    {priority.date || "—"}
                  </Table.Cell>
                </Table.Row>
              {/each}
            </Table.Body>
          </Table.Root>
        {:else}
          <p class="text-sm text-muted-foreground">{group.emptyText}</p>
        {/if}
      </DetailSection>
    {/each}
  {/if}

  <DetailSection title="Attachments">
    <AttachmentList attachments={data?.attachments} />
  </DetailSection>
</div>
