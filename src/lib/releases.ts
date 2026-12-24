import type { CollectionEntry } from 'astro:content';

export type Release = NonNullable<CollectionEntry<'docs'>['data']['release']>;

const tagPrefix: Record<Release['module'], string> = { kori: 'v', openapi: 'openapi/v' };

export const githubReleaseUrl = (module: Release['module'], version: string) =>
  `https://github.com/douglasmai4/kori/releases/tag/${tagPrefix[module]}${version}`;

/** Fragment of a version on its page: none for the first one, its `## v0.4.1` heading for patches. */
export const versionHash = (version: string, index: number) => (index === 0 ? '' : `#v${version.replaceAll('.', '')}`);

export const formatDate = (date: Date | undefined, lang: string) =>
  !date ? (lang === 'pt-BR' ? 'Em breve' : 'Unreleased') : new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
