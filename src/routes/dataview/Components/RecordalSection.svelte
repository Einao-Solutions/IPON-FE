<script lang="ts">
  import DetailField from "./DetailField.svelte";
  import DetailSection from "./DetailSection.svelte";
  import type { RecordalInfo } from "../datahelpers";

  /** "License" or "Mortgage". */
  export let kind: string;
  /** "Licensee" or "Mortgagee". */
  export let partyLabel: string;
  export let info: RecordalInfo | null;
</script>

{#if info}
  <DetailSection title="{kind} information">
    <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
      <DetailField label="{partyLabel} name" value={info.party.name} />
      <DetailField label="Email" value={info.party.email} />
      <DetailField label="Phone" value={info.party.phone} />
      <DetailField label="Nationality" value={info.party.nationality} />
      <DetailField label="City" value={info.party.city} />
      <DetailField label="State" value={info.party.state} />
      <div class="sm:col-span-2 lg:col-span-3">
        <DetailField label="Address" value={info.party.address} />
      </div>
      {#if info.date}
        <DetailField
          label="{kind} date"
          value={new Date(info.date).toLocaleDateString()}
        />
        <DetailField label="{kind} status" value={info.status} />
      {/if}
    </dl>
  </DetailSection>
{/if}
