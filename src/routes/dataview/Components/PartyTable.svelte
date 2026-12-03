<script lang="ts">
  import * as Table from "$lib/components/ui/table";
  import { GetCountryImageLink } from "$lib/helpers";

  type Party = {
    name?: string | null;
    country?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
  };

  export let people: Party[] | null | undefined;
  export let emptyText = "None added";
  /** Registered users have no country or address on record. */
  export let showLocation = true;

  const headClass =
    "h-10 whitespace-nowrap bg-muted/50 text-xs font-semibold uppercase tracking-wide first:rounded-l-lg last:rounded-r-lg";
</script>

{#if people?.length}
  <Table.Root>
    <Table.Header class="[&_tr]:border-0">
      <Table.Row class="border-0 hover:bg-transparent">
        <Table.Head class="{headClass} w-12">#</Table.Head>
        <Table.Head class={headClass}>Name</Table.Head>
        {#if showLocation}
          <Table.Head class={headClass}>Country</Table.Head>
        {/if}
        <Table.Head class={headClass}>Phone</Table.Head>
        <Table.Head class={headClass}>Email</Table.Head>
        {#if showLocation}
          <Table.Head class={headClass}>Address</Table.Head>
        {/if}
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each people as person, i (i)}
        <Table.Row>
          <Table.Cell class="py-3 tabular-nums text-muted-foreground">
            {i + 1}
          </Table.Cell>
          <Table.Cell class="py-3 font-medium text-foreground">
            {person.name || "—"}
          </Table.Cell>
          {#if showLocation}
            <Table.Cell class="py-3">
              {#if person.country}
                <span class="flex items-center gap-2 whitespace-nowrap">
                  <img
                    src={GetCountryImageLink(person.country)}
                    width="20"
                    height="15"
                    alt=""
                    loading="lazy"
                  />
                  {person.country}
                </span>
              {:else}
                —
              {/if}
            </Table.Cell>
          {/if}
          <Table.Cell class="whitespace-nowrap py-3">
            {person.phone || "—"}
          </Table.Cell>
          <Table.Cell class="py-3">{person.email || "—"}</Table.Cell>
          {#if showLocation}
            <Table.Cell class="min-w-48 py-3">
              {person.address || "—"}
            </Table.Cell>
          {/if}
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
{:else}
  <p class="text-sm text-muted-foreground">{emptyText}</p>
{/if}
