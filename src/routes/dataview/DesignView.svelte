<script lang="ts">
  import { mapDesignTypeToString } from "$lib/designutils";
  import { FormApplicationTypes } from "$lib/helpers";
  import { applicationData } from "$lib/store";
  import { getApprovedRecordal } from "./datahelpers";
  import AttachmentList from "./Components/AttachmentList.svelte";
  import DetailField from "./Components/DetailField.svelte";
  import DetailSection from "./Components/DetailSection.svelte";
  import PartyTable from "./Components/PartyTable.svelte";
  import RecordalSection from "./Components/RecordalSection.svelte";

  $: data = $applicationData;
  $: licenseInfo = getApprovedRecordal(
    data,
    FormApplicationTypes.License,
    "Design License Recordal",
  );
  $: mortgageInfo = getApprovedRecordal(
    data,
    FormApplicationTypes.Mortgage,
    "Design Mortgage Recordal",
  );
</script>

<div class="space-y-4">
  <DetailSection title="Design">
    <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <DetailField label="Title of design" value={data?.titleOfDesign} />
      <DetailField
        label="Design type"
        value={data?.designType != null
          ? mapDesignTypeToString(data.designType)
          : null}
      />
      <div class="sm:col-span-2">
        <DetailField
          label="Statement of novelty"
          value={data?.statementOfNovelty}
        />
      </div>
    </dl>
  </DetailSection>

  <DetailSection title="Applicants">
    <PartyTable people={data?.applicants} emptyText="No applicants added" />
  </DetailSection>

  <DetailSection title="Creators">
    <PartyTable people={data?.designCreators} emptyText="No creators added" />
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

  <DetailSection title="Attachments">
    <AttachmentList attachments={data?.attachments} />
  </DetailSection>
</div>
