import { error } from "@sveltejs/kit";
import { NotFoundError, ParsingError, RepositoryNotFoundError } from "@prismicio/client";

import { createClient } from "$lib/prismicio";
import { SITE_NAME, titleFromUid } from "$lib/site";

export async function load({ params, fetch, cookies, parent }) {
  const client = createClient({ fetch, cookies });
  const { settings } = await parent();

  let page;
  try {
    page = await client.getByUID("surgical_grafts", params.uid);
  } catch (e) {
    // Only "no such document" is a 404. Anything else (Prismic unreachable, a
    // bad ref, the repository itself missing) stays a 500, so an outage is
    // never served as "not found". RepositoryNotFoundError extends NotFoundError.
    // One more 404: the client does not escape a backslash, so a uid ending in one
    // (/surgical-grafts/a%5C) makes a query Prismic refuses to parse, and no uid
    // holds a backslash (#177). Prismic refuses other queries the same way, for
    // instance after a mistake in `routes`; those stay a 500.
    const noSuchPage =
      (e instanceof NotFoundError && !(e instanceof RepositoryNotFoundError)) ||
      (e instanceof ParsingError && params.uid.includes("\\"));
    if (!noSuchPage) throw e;
    const message = settings?.not_found_message || 'Page "{page}" not found';
    throw error(
      404,
      message.replaceAll("{page}", () => params.uid),
    );
  }

  return {
    page,
    title: page.data.meta_title || titleFromUid(page.uid, settings?.site_name || SITE_NAME),
    meta_description: page.data.meta_description,
    meta_title: page.data.meta_title,
    meta_image: page.data.meta_image.url,
  };
}

export async function entries() {
  const client = createClient();

  const pages = await client.getAllByType("surgical_grafts");
  return pages.map((page) => {
    return { uid: page.uid };
  });
}
