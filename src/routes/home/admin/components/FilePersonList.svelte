<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import Icon from "@iconify/svelte";
  import { emptyFilePerson, type FilePerson } from "$lib/utils/createFileApi";

  export let people: FilePerson[] = [];
  /** Singular noun for one entry, e.g. "Applicant". */
  export let label: string;
  /** Keeps input ids unique when several lists share a form. */
  export let idPrefix: string;
  export let disabled = false;

  const fields: { key: keyof FilePerson; label: string; wide?: boolean }[] = [
    { key: "name", label: "Name" },
    { key: "country", label: "Nationality" },
    { key: "state", label: "State" },
    { key: "city", label: "City" },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "address", label: "Address", wide: true },
  ];

  function add() {
    people = [...people, emptyFilePerson()];
  }

  function remove(index: number) {
    people = people.filter((_, i) => i !== index);
  }
</script>

<div class="space-y-3">
  {#each people as person, index}
    <div class="space-y-3 rounded-md border border-slate-200 p-3">
      <div class="flex items-center justify-between">
        <p class="text-sm font-medium text-slate-700">{label} {index + 1}</p>
        <Button
          variant="ghost"
          size="sm"
          class="text-red-600 hover:bg-red-50 hover:text-red-700"
          on:click={() => remove(index)}
          {disabled}
        >
          Remove
        </Button>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {#each fields as field}
          <div class="space-y-1.5 {field.wide ? 'sm:col-span-2' : ''}">
            <Label for="{idPrefix}-{index}-{field.key}">{field.label}</Label>
            <Input
              id="{idPrefix}-{index}-{field.key}"
              bind:value={person[field.key]}
              {disabled}
            />
          </div>
        {/each}
      </div>
    </div>
  {/each}
  <Button variant="outline" size="sm" on:click={add} {disabled}>
    <Icon icon="mdi:plus" width="1em" height="1em" class="mr-1.5" />
    Add {label.toLowerCase()}
  </Button>
</div>
