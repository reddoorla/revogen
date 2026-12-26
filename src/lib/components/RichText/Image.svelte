<script lang="ts">
  import { PrismicImage, type RichTextComponentProps } from "@prismicio/svelte";
  import RichTextLink from "./RichTextLink.svelte";

  const { node }: RichTextComponentProps = $props();
</script>

<!-- @prismicio/svelte's own markup for an image block, with this site's link rules (#96). -->
{#if node.type === "image"}
  <p class="block-img">
    {#if node.linkTo}
      <RichTextLink field={node.linkTo}>
        <PrismicImage field={node} />
      </RichTextLink>
    {:else}
      <PrismicImage field={node} />
    {/if}
  </p>
{/if}
