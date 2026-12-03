<script lang="ts">
  export let title: string;
</script>

<section class="rounded-xl bg-background p-5 sm:p-6">
  <h2
    class="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
  >
    {title}
  </h2>
  <div class="mt-4">
    <slot />
  </div>
</section>
