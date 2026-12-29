<script lang="ts">
  import type { RichTextComponentProps } from "@prismicio/svelte";
  import RichTextLink from "./RichTextLink.svelte";

  const { node, children }: RichTextComponentProps = $props();
</script>

<RichTextLink field={node.type === "hyperlink" ? node.data : undefined}>
  {@render children()}
</RichTextLink>
