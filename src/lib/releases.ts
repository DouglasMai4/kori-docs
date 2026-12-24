import type { CollectionEntry } from 'astro:content';

export type Release = NonNullable<CollectionEntry<'docs'>['data']['release']>;

const modules: Record<Release['module'], { name: string; tagPrefix: string }> = {
  kori: { name: 'Kori', tagPrefix: 'v' },
  openapi: { name: 'OpenAPI', tagPrefix: 'openapi/v' },
};

export const moduleName = (module: Release['module']) => modules[module].name;

export const githubReleaseUrl = (module: Release['module'], version: string) =>
  `https://github.com/douglasmai4/kori/releases/tag/${modules[module].tagPrefix}${version}`;

/** Fragment of a version on its page: none for the first one, its `## v0.4.1` heading for patches. */
export const versionHash = (version: string, index: number) => (index === 0 ? '' : `#v${version.replaceAll('.', '')}`);

export const formatDate = (date: Date, lang: string) =>
  new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
