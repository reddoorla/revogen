<script lang="ts">
  // The home cards as an editor would fill them, for tests/content/home-cards.spec.ts
  // (#161): half-filled and surplus rows too, which the live page does not have.
  // Behind the /dev guard.
  import type { Content } from "@prismicio/client";
  import HomePageAnim from "$lib/slices/HomePageAnim/index.svelte";

  const image = (name: string, alt: string | null) => ({
    id: name,
    alt,
    url: `https://images.prismic.io/revogen/${name}.png?auto=format,compress`,
    copyright: null,
    dimensions: { width: 40, height: 40 },
    edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
  });
  const link = (path: string) => ({ link_type: "Web", url: `https://example.com${path}` });

  const cards = [
    { title: "First Card", pitch: "First line", link: link("/1"), image: image("one", "a graft") },
    { title: "No Image", pitch: "x", link: link("/no-image"), image: {} },
    // No alt in the media library: the card's title stands in.
    { title: "Second Card", pitch: "Second line", link: link("/2"), image: image("two", null) },
    { title: "No Link", pitch: "x", link: { link_type: "Any" }, image: image("x", null) },
    { title: null, pitch: "x", link: link("/no-title"), image: image("y", null) },
    { title: "Third Card", pitch: "Third line", link: link("/3"), image: image("three", null) },
    { title: "Fourth Card", pitch: "x", link: link("/4"), image: image("four", null) },
  ].map((card) => ({ ...card, hover_image: image("hover", "never read out") }));

  const slice = {
    slice_type: "home_page_anim",
    variation: "default",
    primary: { cards },
    items: [],
  } as unknown as Content.HomePageAnimSlice;
</script>

<HomePageAnim {slice} index={0} slices={[slice]} context={{}} />
