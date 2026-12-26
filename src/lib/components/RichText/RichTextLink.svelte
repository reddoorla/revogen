<script lang="ts">
  import { asLinkAttrs, type LinkField } from "@prismicio/client";
  import type { Snippet } from "svelte";
  import { linkTargetAttrs } from "$lib/links";

  const { field, children }: { field: LinkField | undefined; children: Snippet } = $props();

  const base = $derived(asLinkAttrs(field));
  const targetAttrs = $derived(linkTargetAttrs(base.href, field));
</script>

<!-- A link to a deleted document has no href; "" is what PrismicLink renders for it. -->
<a
  href={base.href ?? ""}
  target={targetAttrs.target ?? base.target}
  rel={targetAttrs.rel ?? base.rel}
>
  {@render children()}
</a>
