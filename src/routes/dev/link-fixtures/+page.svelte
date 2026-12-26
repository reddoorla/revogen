<script lang="ts">
  import type { RichTextField } from "@prismicio/client";
  import DefaultButton from "$lib/components/Buttons/DefaultButton.svelte";
  import HubDocLink from "$lib/components/HubDocLink.svelte";
  import RichText from "$lib/components/RichText/RichText.svelte";
  import * as fixtures from "../../../../tests/links/fixtures";

  const cases = Object.entries(fixtures);

  const linkedParagraph = (text: string, data: unknown) => ({
    type: "paragraph",
    text,
    spans: [{ type: "hyperlink", start: 0, end: text.length, data }],
  });

  const richText = [
    ...cases.map(([, field]) => linkedParagraph("text" in field ? String(field.text) : "", field)),
    // A document deleted since the link was made: Prismic sends no url for it.
    linkedParagraph("Deleted page", {
      link_type: "Document",
      id: "deleted",
      type: "page",
      tags: [],
      isBroken: true,
    }),
  ] as unknown as RichTextField;

  const image = (alt: string, linkTo?: unknown) => ({
    type: "image",
    id: alt,
    alt,
    url: "https://images.prismic.io/revogen/fixture.png?auto=format,compress",
    copyright: null,
    dimensions: { width: 40, height: 40 },
    edit: { x: 0, y: 0, zoom: 1, background: "transparent" },
    linkTo,
  });

  const richTextImages = [
    ...cases.map(([name, field]) => image(name, field)),
    image("unlinked"),
  ] as unknown as RichTextField;
</script>

<svelte:head>
  <title>link fixtures — Reddoor</title>
</svelte:head>

<main class="min-h-screen bg-black p-8 text-white">
  <h1>Link fixtures</h1>
  <section data-testid="buttons">
    {#each cases as [name, field] (name)}
      <div data-case={name}>
        <DefaultButton href={"url" in field ? field.url : ""} {field}>{name}</DefaultButton>
      </div>
    {/each}
  </section>
  <section data-testid="hub">
    {#each cases as [name, field] (name)}
      <div data-case={name}><HubDocLink doc={field} /></div>
    {/each}
  </section>
  <section data-testid="rich-text">
    <RichText field={richText} />
  </section>
  <section data-testid="rich-text-images">
    <RichText field={richTextImages} />
  </section>
</main>
