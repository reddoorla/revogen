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
    // ParsingError is a 404 too: the uid is the query's only variable part, and
    // the client does not escape a trailing backslash (/surgical-grafts/a%5C),
    // so a query Prismic cannot parse means a uid no document can have (#177).
    const noSuchPage =
      (e instanceof NotFoundError && !(e instanceof RepositoryNotFoundError)) ||
      e instanceof ParsingError;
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
