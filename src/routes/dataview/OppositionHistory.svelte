<script lang="ts">
  import ChevronDown from "lucide-svelte/icons/chevron-down";
  import CompletePaymentAction from "$lib/components/CompletePaymentAction.svelte";
  import AppStatusTag from "$lib/components/ui/ApplicationStatusTag/AppStatusTag.svelte";
  import { Button } from "$lib/components/ui/button";
  import * as DropdownMenu from "$lib/components/ui/dropdown-menu";
  import * as Table from "$lib/components/ui/table";
  import {
    FormApplicationTypes,
    type OppositionHistoryType,
  } from "$lib/helpers";
  import { isAwaitingApplicationPayment } from "$lib/utils/applicationPayment";
  import { mapDateToString } from "../home/components/dashboardutils";

  // The API answers in camelCase, while OppositionHistoryType is PascalCase.
  type Opposition = Partial<OppositionHistoryType> & {
    id: string;
    oppositionDate?: string;
    name?: string;
    status?: number | null;
    paymentId?: string | null;
  };

  export let allOppositions: Opposition[];
  export let fileData: { id: string };

  const headClass =
    "h-11 whitespace-nowrap text-xs font-semibold uppercase tracking-wide";
</script>

<div class="overflow-hidden rounded-xl bg-background">
  <Table.Root>
    <Table.Header class="[&_tr]:border-0">
      <Table.Row class="border-0 bg-muted/50 hover:bg-muted/50">
        <Table.Head class="{headClass} w-12">#</Table.Head>
        <Table.Head class={headClass}>Opposition date</Table.Head>
        <Table.Head class={headClass}>Opposer name</Table.Head>
        <Table.Head class={headClass}>Application status</Table.Head>
        <Table.Head class="{headClass} text-right">Actions</Table.Head>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      {#each allOppositions ?? [] as opposition, i (i)}
        {@const status = opposition.status ?? opposition.Status}
        <Table.Row>
          <Table.Cell class="py-3 tabular-nums text-muted-foreground">
            {i + 1}
          </Table.Cell>
          <Table.Cell class="whitespace-nowrap py-3 text-muted-foreground">
            {mapDateToString(
              opposition.oppositionDate ?? opposition.OppositionDate,
            )}
          </Table.Cell>
          <Table.Cell class="py-3 font-medium text-foreground">
            {opposition.name ?? opposition.Name ?? "—"}
          </Table.Cell>
          <Table.Cell class="py-3">
            <AppStatusTag value={status ?? undefined} />
          </Table.Cell>
          <Table.Cell class="py-3 text-right">
            {#if isAwaitingApplicationPayment(status)}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild let:builder>
                  <Button builders={[builder]} variant="secondary" size="sm">
                    More actions
                    <ChevronDown class="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content align="end" class="border-0 shadow-lg">
                  <CompletePaymentAction
                    application={{
                      id: opposition.id,
                      status,
                      paymentId: opposition.paymentId ?? opposition.PaymentId,
                      applicationType: FormApplicationTypes.NewOpposition,
                      fileId: fileData.id,
                    }}
                  />
                </DropdownMenu.Content>
              </DropdownMenu.Root>
            {:else}
              <span class="text-muted-foreground">—</span>
            {/if}
          </Table.Cell>
        </Table.Row>
      {:else}
        <Table.Row class="hover:bg-transparent">
          <Table.Cell colspan={5} class="py-16 text-center">
            <p class="text-sm font-medium text-foreground">
              No opposition history
            </p>
            <p class="mt-1 text-sm text-muted-foreground">
              Oppositions filed against this file will appear here.
            </p>
          </Table.Cell>
        </Table.Row>
      {/each}
    </Table.Body>
  </Table.Root>
</div>
