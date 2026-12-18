<script lang="ts">
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import Icon from "@iconify/svelte";

  export let variant: "banner" | "sidebar" = "banner";
  export let dismissible = true;

  const STORAGE_KEY = "ipon_hide_seasons_greetings_2026";
  let dismissed = false;

  onMount(() => {
    if (dismissible && typeof sessionStorage !== "undefined") {
      dismissed = sessionStorage.getItem(STORAGE_KEY) === "1";
    }
  });

  function dismiss() {
    dismissed = true;
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, "1");
    }
  }
</script>

{#if variant === "banner"}
  {#if !dismissed}
    <div
      transition:fade={{ duration: 200 }}
      role="region"
      aria-label="Season's Greetings"
      class="relative overflow-hidden rounded-2xl border border-amber-300/50 bg-gradient-to-r from-green-900 via-green-800 to-emerald-800 text-white shadow-md"
    >
      <!-- Subtle festive corner glow & snowflake ornaments -->
      <div
        class="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-amber-300/15 blur-2xl"
        aria-hidden="true"
      ></div>
      <div
        class="pointer-events-none absolute -left-8 -bottom-8 h-32 w-32 rounded-full bg-red-500/10 blur-2xl"
        aria-hidden="true"
      ></div>

      <!-- Decorative snowflakes & stars -->
      <span
        class="pointer-events-none absolute right-14 top-3 text-amber-200/40 twinkle-slow hidden sm:inline-flex"
        aria-hidden="true"
      >
        <Icon icon="mdi:snowflake" class="h-5 w-5" />
      </span>
      <span
        class="pointer-events-none absolute right-28 bottom-2.5 text-white/25 twinkle-delayed hidden md:inline-flex"
        aria-hidden="true"
      >
        <Icon icon="mdi:sparkles" class="h-4 w-4" />
      </span>
      <span
        class="pointer-events-none absolute right-44 top-2.5 text-amber-200/30 twinkle-slow hidden lg:inline-flex"
        aria-hidden="true"
      >
        <Icon icon="mdi:snowflake" class="h-3.5 w-3.5" />
      </span>

      <div
        class="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 pr-11"
      >
        <div class="flex items-center gap-3.5 min-w-0">
          <div
            class="relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-amber-200/40 backdrop-blur-sm"
            aria-hidden="true"
          >
            <Icon icon="mdi:pine-tree" class="h-6 w-6 text-amber-200" />
            <span
              class="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-green-900"
            ></span>
          </div>

          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-0.5">
              <span
                class="inline-flex items-center gap-1 rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-200 ring-1 ring-amber-300/30"
              >
                <Icon icon="mdi:star-four-points" class="h-3 w-3" />
                Season&rsquo;s Greetings
              </span>
            </div>
            <p class="text-sm sm:text-base font-semibold text-white leading-snug">
              Warm wishes this festive season from the Intellectual Property Office Nigeria
            </p>
            <p class="text-xs sm:text-sm text-green-100/90 leading-snug mt-0.5">
              Wishing you joy, peace, and a prosperous New Year ahead.
            </p>
          </div>
        </div>

        {#if dismissible}
          <button
            type="button"
            on:click={dismiss}
            aria-label="Dismiss season's greetings banner"
            class="absolute right-3 top-3 rounded-lg p-1.5 text-green-100/80 hover:bg-white/15 hover:text-white transition-colors"
          >
            <Icon icon="mdi:close" class="h-4 w-4" />
          </button>
        {/if}
      </div>
    </div>
  {/if}
{:else}
  <!-- Sidebar festive card -->
  <div
    role="complementary"
    aria-label="Season's Greetings"
    class="relative overflow-hidden rounded-xl border border-amber-300/40 bg-gradient-to-br from-green-800 via-emerald-800 to-green-900 px-3.5 py-3 text-white shadow-sm"
  >
    <div
      class="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-amber-300/15 blur-xl"
      aria-hidden="true"
    ></div>
    <span
      class="pointer-events-none absolute right-2.5 top-2 text-amber-200/45 twinkle-slow"
      aria-hidden="true"
    >
      <Icon icon="mdi:snowflake" class="h-4 w-4" />
    </span>
    <span
      class="pointer-events-none absolute right-7 bottom-2 text-white/25 twinkle-delayed"
      aria-hidden="true"
    >
      <Icon icon="mdi:sparkles" class="h-3.5 w-3.5" />
    </span>

    <div class="relative z-10 flex items-start gap-2.5">
      <div
        class="relative mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-amber-200/35"
        aria-hidden="true"
      >
        <Icon icon="mdi:pine-tree" class="h-4 w-4 text-amber-200" />
        <span
          class="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500 ring-1 ring-green-900"
        ></span>
      </div>
      <div class="min-w-0 pr-3">
        <p class="text-xs font-bold tracking-wide text-amber-200 uppercase">
          Season&rsquo;s Greetings
        </p>
        <p class="text-xs text-green-50/95 leading-relaxed mt-0.5">
          Happy Holidays &amp; a prosperous New Year!
        </p>
      </div>
    </div>
  </div>
{/if}

<style>
  @keyframes twinkle {
    0%,
    100% {
      opacity: 0.35;
      transform: scale(0.95);
    }
    50% {
      opacity: 0.85;
      transform: scale(1.08);
    }
  }

  .twinkle-slow {
    animation: twinkle 3.6s ease-in-out infinite;
  }

  .twinkle-delayed {
    animation: twinkle 4.2s ease-in-out 1.2s infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .twinkle-slow,
    .twinkle-delayed {
      animation: none;
    }
  }
</style>
