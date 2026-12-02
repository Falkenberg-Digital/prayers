// The prayers and the pronunciation word list. Texts live in ./prayers/*.txt in the markup of
// docs/specs/prayer-markup.md; the command line tool (tools/speak_fixed.py) reads the same files.
// Later they may come from the database; pages only use this module's functions.
import lexicon from './lexicon.txt?raw';

export interface Prayer {
	/** Also the URL segment: /gebet/<id>/ */
	id: string;
	title: string;
	/** Marked-up text. */
	text: string;
	/** Whether the text is the user's own (editable starting point) rather than a prayer. */
	own?: boolean;
}

const files = import.meta.glob<string>('./prayers/*.txt', {
	query: '?raw',
	import: 'default',
	eager: true
});
const file = (id: string) => {
	const text = files[`./prayers/${id}.txt`];
	if (text === undefined) throw new Error(`missing prayer text ${id}.txt`);
	return text.trim();
};

/** In the order they are prayed in the Rosary; Kyrie last. */
export const PRAYERS: readonly Prayer[] = [
	{ id: 'kreuzzeichen', title: 'Kreuzzeichen', text: file('kreuzzeichen') },
	{ id: 'vaterunser', title: 'Vaterunser', text: file('vaterunser') },
	{ id: 'ave-maria', title: 'Ave Maria', text: file('ave-maria') },
	{ id: 'ehre-sei-dem-vater', title: 'Ehre sei dem Vater', text: file('ehre-sei-dem-vater') },
	{ id: 'glaubensbekenntnis', title: 'Glaubensbekenntnis', text: file('glaubensbekenntnis') },
	{ id: 'fatima-gebet', title: 'Fatima-Gebet', text: file('fatima-gebet') },
	{ id: 'salve-regina', title: 'Salve Regina', text: file('salve-regina') },
	{ id: 'kyrie', title: 'Kyrie', text: file('kyrie') },
	{
		id: 'eigener-text',
		title: 'Eigener Text',
		text: 'Schreib hier deinen eigenen Text. | Er wird ganz ruhig vorgelesen.',
		own: true
	}
];

export const findPrayer = (id: string): Prayer | undefined => PRAYERS.find((p) => p.id === id);

export const LEXICON: string = lexicon;
