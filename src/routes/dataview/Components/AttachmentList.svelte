<script lang="ts">
  import ExternalLink from "lucide-svelte/icons/external-link";
  import Eye from "lucide-svelte/icons/eye";
  import * as Dialog from "$lib/components/ui/dialog";
  import { Button } from "$lib/components/ui/button";
  import { MapAttachmentToString } from "$lib/helpers";

  type Attachment = { name: string; url: string[] | string | null };

  export let attachments: Attachment[] | null | undefined;
  /** Turns a stored attachment reference into a URL the browser can open. */
  export let resolveUrl: (url: string) => string = (url) => url;
  export let emptyText = "No attachments";

  let showPreview = false;
  let previewUrl = "";
  let previewTitle = "";

  // The file name can be the end of the path or a query value (?fileId=logo.png).
  $: previewIsImage = /\.(png|jpe?g)(?=$|[?#&])/i.test(previewUrl);

  function linksOf(attachment: Attachment): string[] {
    if (Array.isArray(attachment.url)) return attachment.url;
    return attachment.url ? [attachment.url] : [];
  }

  function preview(title: string, link: string) {
    previewTitle = title;
    previewUrl = resolveUrl(link);
    showPreview = true;
  }
</script>

<Dialog.Root bind:open={showPreview}>
  <Dialog.Content
    class="flex h-[90vh] w-[95vw] max-w-5xl flex-col gap-0 overflow-hidden border-0 p-0 sm:rounded-xl"
  >
    <Dialog.Header class="px-6 py-4">
      <Dialog.Title class="pr-8 text-base">{previewTitle}</Dialog.Title>
    </Dialog.Header>
    <div class="min-h-0 flex-1 bg-muted">
      {#if previewIsImage}
        <img
          src={previewUrl}
          alt={previewTitle}
          class="h-full w-full object-contain"
        />
      {:else}
        <iframe src={previewUrl} title={previewTitle} class="h-full w-full"
        ></iframe>
      {/if}
    </div>
  </Dialog.Content>
</Dialog.Root>

{#if attachments?.length}
  <ul class="space-y-2">
    {#each attachments as attachment}
      {@const title = MapAttachmentToString(attachment.name)}
      {@const links = linksOf(attachment)}
      <li
        class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-muted/50 px-4 py-2.5"
      >
        <p class="text-sm font-medium text-foreground">{title}</p>
        <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
          {#each links as link, i}
            {@const suffix = links.length > 1 ? ` ${i + 1}` : ""}
            <div class="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                class="gap-1.5 text-green-800 hover:bg-green-100 hover:text-green-900"
                on:click={() => preview(`${title}${suffix}`, link)}
              >
                <Eye class="h-4 w-4" />
                View{suffix}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                class="h-9 w-9 text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                href={resolveUrl(link)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open {title}{suffix} in a new tab"
              >
                <ExternalLink class="h-4 w-4" />
              </Button>
            </div>
          {/each}
        </div>
      </li>
    {/each}
  </ul>
{:else}
  <p class="text-sm text-muted-foreground">{emptyText}</p>
{/if}
