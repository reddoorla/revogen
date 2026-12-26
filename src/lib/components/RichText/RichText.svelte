<script lang="ts">
  import type { RichTextField } from "@prismicio/client";
  import { PrismicRichText, type RichTextComponents } from "@prismicio/svelte";
  import Hyperlink from "./Hyperlink.svelte";
  import Image from "./Image.svelte";

  const { field, components = {} }: { field: RichTextField; components?: RichTextComponents } =
    $props();
</script>

<PrismicRichText {field} components={{ hyperlink: Hyperlink, image: Image, ...components }} />
