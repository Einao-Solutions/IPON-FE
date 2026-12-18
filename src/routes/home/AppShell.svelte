<script lang="ts">
  import SideMenu from "./SideMenu.svelte";
  import { Input } from "$lib/components/ui/input";
  import { Button } from "$lib/components/ui/button";
  import { loggedInUser } from "$lib/store";
  import { onMount } from "svelte";
  import FilterFile from "./FilterFile.svelte";
  import NotificationBell from "./NotificationBell.svelte";
  import { goto } from "$app/navigation";
  import { toast } from "svelte-sonner";
  import { isLoggingOut, logout as signOut } from "$lib/logout";

  $: userName = "";
  let filterFiles: any = null;
  let showFilterSheet: boolean = false;
  let searchTitle: string | null = null;
  let showUserMenu = false;
  let isMobileSidebarOpen = false;

  loggedInUser.subscribe((user) => {
    userName = [user?.firstName, user?.lastName].filter(Boolean).join(" ");
  });

  function handleHeaderSearch() {
    if (!searchTitle) return;
    const trimmed = searchTitle.trim();
    if (!trimmed) return;
    if (trimmed.toUpperCase().startsWith("OPP-")) {
      const id = trimmed.substring(4).toLowerCase();
      goto(`/home/other-applications?oppositionId=${encodeURIComponent(id)}`);
    } else if (/^AVS-/i.test(trimmed)) {
      goto(
        `/home/other-applications?tab=availabilitysearch&q=${encodeURIComponent(trimmed.toUpperCase())}`,
      );
    } else {
      goto(`/files?title=${encodeURIComponent(trimmed)}`);
    }
  }

  function toggleMobileSidebar() {
    isMobileSidebarOpen = !isMobileSidebarOpen;
  }

  function closeMobileSidebar() {
    isMobileSidebarOpen = false;
  }

  onMount(async () => {
    if (
      typeof window !== "undefined" &&
      window.location.pathname.startsWith("/auth")
    ) {
      return;
    }

    const cookies = document.cookie.split(";").map((c) => c.trim());
    const tokenCookie = cookies.find((c) => c.startsWith("auth_token="));
    const userCookie = cookies.find((c) => c.startsWith("user="));
    
    if (!tokenCookie && !userCookie) {
      toast.error("Please login", {
        position: "top-right",
      });
      goto("/auth");
    }
  });

  let filterData = {};

  function logout() {
    showUserMenu = false;
    void signOut();
  }

  function toggleUserMenu() {
    showUserMenu = !showUserMenu;
  }

  function handleClickOutside(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-menu-container')) {
      showUserMenu = false;
    }
  }
</script>

<svelte:window on:click={handleClickOutside} />

{#if showFilterSheet && filterFiles}
  <svelte:component this={filterFiles} {...filterData} />
{/if}

<!-- Covers the page while signing out. The background matches the login page,
     so the handoff to it reads as one continuous transition. -->
{#if $isLoggingOut}
  <div
    class="logout-overlay fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-50 to-slate-100"
    role="status"
    aria-live="polite"
  >
    <span
      class="h-8 w-8 rounded-full border-2 border-green-700 border-t-transparent motion-safe:animate-spin"
      aria-hidden="true"
    ></span>
    <p class="text-sm font-medium text-slate-600">Signing you out…</p>
  </div>
{/if}

<div class="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100">
  <!-- Modern Header - STICKY, FULL WIDTH (above sidebar) -->
  <header class="sticky top-0 z-40 flex-shrink-0 bg-white border-b border-slate-200/60">
    <div class="flex flex-wrap md:flex-nowrap items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 gap-2.5 sm:gap-4">
      <!-- Left: hamburger + coat of arms -->
      <div class="order-1 flex items-center gap-2 sm:gap-3 min-w-0">
        <Button
          variant="ghost"
          size="sm"
          aria-label="Toggle navigation menu"
          class="lg:hidden p-2 hover:bg-slate-100 rounded-lg flex-shrink-0"
          on:click={toggleMobileSidebar}
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </Button>
        <a href="/home/dashboard" class="flex items-center gap-2 flex-shrink-0">
          <img src="/ministry.png" alt="logo" class="h-8 sm:h-10 w-auto object-contain" />
        </a>
      </div>

      <!-- Search Bar with Icon (full width 2nd row on mobile, centered inline on md+) -->
      <form
        on:submit|preventDefault={handleHeaderSearch}
        class="order-3 md:order-2 w-full md:w-auto md:flex-1 md:max-w-md relative group"
      >
        <svg
          class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-400 transition-colors group-focus-within:text-green-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <Input
          placeholder="Search files, applicants, file numbers, OPP-... or AVS-..."
          bind:value={searchTitle}
          type="search"
          aria-label="Search files, applicants, file numbers, OPP or AVS"
          class="pl-9 sm:pl-10 pr-16 md:pr-4 py-2 sm:py-2.5 w-full text-sm border-slate-200 bg-slate-50/50 focus:bg-white focus:border-green-400 focus:ring-2 focus:ring-green-100 rounded-xl transition-all duration-200"
        />
        {#if searchTitle?.trim()}
          <button
            type="submit"
            class="md:hidden absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-green-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-green-700 transition-colors"
          >
            Go
          </button>
        {/if}
      </form>

      <!-- Right cluster: bell + user menu -->
      <div class="order-2 md:order-3 flex items-center gap-1 sm:gap-2 flex-shrink-0">
        <!-- Notifications Bell -->
        <NotificationBell />

        <!-- User Menu -->
        <div class="relative user-menu-container">
          <button
            on:click|stopPropagation={toggleUserMenu}
            class="flex items-center gap-1.5 sm:gap-3 px-1.5 sm:px-3 py-1.5 sm:py-2 rounded-xl hover:bg-slate-100 transition-all duration-200 group"
            aria-label="User menu"
          >
            <span class="hidden sm:inline max-w-[140px] lg:max-w-[200px] truncate text-sm font-medium text-slate-700 group-hover:text-slate-900">
              {userName}
            </span>
            <div
              class="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-green-500 to-green-800 flex items-center justify-center text-white font-semibold text-xs sm:text-sm shadow-md ring-2 ring-white transition-transform duration-200 group-hover:scale-105 flex-shrink-0"
            >
              {userName
                ? userName
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()
                : ""}
            </div>
            <svg
              class="w-4 h-4 text-slate-400 transition-transform duration-200 flex-shrink-0 {showUserMenu ? 'rotate-180' : ''}"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          <!-- Dropdown Menu -->
          {#if showUserMenu}
            <div class="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div class="px-4 py-3 border-b border-slate-100 bg-slate-50">
                <p class="text-sm font-semibold text-slate-900 truncate">{userName}</p>
                <p class="text-xs text-slate-500 mt-0.5">Manage your account</p>
              </div>
              <ul class="py-2">
                <li>
                  <a
                    href="/home/profile"
                    class="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Profile Settings
                  </a>
                </li>
                <li class="border-t border-slate-100 mt-1 pt-1">
                  <button
                    class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150"
                    on:click={logout}
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          {/if}
          </div>
        </div>

    </div>
  </header>

  <!-- Body: sidebar + main content (below header) -->
  <div class="flex flex-1 min-h-0">
    <!-- Desktop Sidebar Navigation (fixed, doesn't scroll with page) -->
    <nav class="hidden lg:block fixed left-0 top-[64px] h-[calc(100dvh-64px)] w-56 z-30">
      <SideMenu />
    </nav>

    <!-- Mobile Sidebar Overlay (covers entire viewport incl. header) -->
    {#if isMobileSidebarOpen}
      <div
        class="fixed inset-0 bg-black bg-opacity-50 z-50 lg:hidden"
        on:click={closeMobileSidebar}
        on:keydown={(e) => e.key === 'Escape' && closeMobileSidebar()}
        role="button"
        tabindex="0"
      ></div>
    {/if}

    <!-- Mobile Sidebar (overlays header too) -->
    <nav
      class="lg:hidden fixed left-0 top-0 h-[100dvh] w-56 shadow-lg z-[60] transform transition-transform duration-300 {isMobileSidebarOpen
        ? 'translate-x-0'
        : '-translate-x-full'}"
    >
      <SideMenu />
    </nav>

    <!-- Main Content -->
    <main class="flex-1 min-w-0 lg:ml-56">
      <slot />
    </main>
  </div>
</div>

<style>
  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes slide-in-from-top-2 {
    from {
      transform: translateY(-8px);
    }
    to {
      transform: translateY(0);
    }
  }

  .animate-in {
    animation: fade-in 0.2s ease-out, slide-in-from-top-2 0.2s ease-out;
  }

  .logout-overlay {
    animation: fade-in 0.2s ease-out;
  }

  @media (prefers-reduced-motion: reduce) {
    .logout-overlay {
      animation: none;
    }
  }
</style>