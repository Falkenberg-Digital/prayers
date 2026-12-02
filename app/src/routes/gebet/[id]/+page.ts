import { error } from '@sveltejs/kit';
import { findPrayer, PRAYERS } from '#lib/content/prayers.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => PRAYERS.map(({ id }) => ({ id }));

export const load: PageLoad = ({ params }) => {
	const prayer = findPrayer(params.id);
	if (!prayer) error(404, 'There is no prayer with this name.');
	return { prayer };
};
