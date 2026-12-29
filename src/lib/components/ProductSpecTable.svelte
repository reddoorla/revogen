<script lang="ts">
  // Shared product spec table for the TwoCol `imageTableText` and `tableText`
  // variations. Renders an ARIA table (role="table"/row/columnheader/cell) so
  // screen readers get row/column association. One grid sizes the columns for
  // every row (each row is a subgrid): the sizes and the part number take what
  // they need, and the description takes the rest, so a size never runs into the
  // next column. When a row is full the description wraps first; below lg a size may
  // break between its number and unit too, or the table would not fit (#149).
  interface ProductRow {
    description?: string | null;
    size_one?: string | null;
    size_two?: string | null;
    product_number?: string | null;
  }

  let {
    products = [],
    tableColumn = null,
    colOneLabel = null,
    colTwoLabel = null,
    colThreeLabel = null,
    lastColLabel = null,
    ariaLabel = "Product specifications",
    class: passedClass = "",
  }: {
    products: ProductRow[];
    tableColumn?: string | null;
    colOneLabel?: string | null;
    colTwoLabel?: string | null;
    colThreeLabel?: string | null;
    lastColLabel?: string | null;
    ariaLabel?: string;
    class?: string;
  } = $props();

  const noSizes = $derived(tableColumn === "desc & #, no sizes");
  const twoSizes = $derived(tableColumn === "desc and two sizes and #");
  // The part number's heading may wrap past a third of the table, to leave the
  // description its room. The number itself never breaks: "RBA2001FD-S" split at
  // its hyphen reads as another product.
  const columns = $derived(
    [
      "minmax(min-content, 1fr)",
      ...(noSizes ? [] : ["auto"]),
      ...(twoSizes ? ["auto"] : []),
      "fit-content(33%)",
    ].join(" "),
  );
</script>

<!--
  Roles intentionally turn this grid into an accessible table. Svelte's
  a11y linter flags `columnheader`/`cell` as "interactive" roles on a <p>, which
  is a false positive for table roles — hence the per-element svelte-ignore.
-->
<div
  class="w-full grid gap-y-2 gap-x-2 lg:gap-x-4 {passedClass}"
  style:grid-template-columns={columns}
  role="table"
  aria-label={ariaLabel}
>
  <div role="row" class="col-span-full grid grid-cols-subgrid border-b border-white pb-2">
    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <p role="columnheader" class="uppercase">{colOneLabel || "description"}</p>
    {#if !noSizes}
      <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
      <p role="columnheader" class="uppercase">{colTwoLabel || "size"}</p>
    {/if}
    {#if twoSizes}
      <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
      <p role="columnheader" class="uppercase">{colThreeLabel || "size"}</p>
    {/if}
    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <p role="columnheader" class="uppercase">{lastColLabel || "part number"}</p>
  </div>
  {#each products as product, productIndex (productIndex)}
    <div role="row" class="col-span-full grid grid-cols-subgrid">
      <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
      <p role="cell">{product.description}</p>
      {#if !noSizes}
        <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
        <p role="cell" class="lg:whitespace-nowrap">{product.size_one}</p>
      {/if}
      {#if twoSizes}
        <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
        <p role="cell" class="lg:whitespace-nowrap">{product.size_two}</p>
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
      <p role="cell" class="whitespace-nowrap">{product.product_number}</p>
    </div>
  {/each}
</div>
