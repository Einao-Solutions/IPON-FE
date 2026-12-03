<script lang="ts">
  export let label: string;
  export let value: string | number | null | undefined = undefined;

  $: isEmpty = value === null || value === undefined || value === "";
</script>

<!-- Meant to sit inside a <dl>. Slot content replaces the plain value. -->
<div class="min-w-0">
  <dt class="text-xs font-medium text-muted-foreground">{label}</dt>
  <dd class="mt-1 break-words text-sm text-foreground">
    <slot>{isEmpty ? "—" : value}</slot>
  </dd>
</div>
