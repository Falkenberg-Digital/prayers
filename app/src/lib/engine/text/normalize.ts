// Text normalization before eSpeak: a port of normalize_text (src/tiny_voca/text.py) and normalize_de
// (src/tiny_voca/text_de.py). Numbers, dates, times, units and abbreviations become words.
// Must stay identical to the Python version: the model was trained on its output (see engine tests).

const W = '[\\p{L}\\p{N}_]'; // Python's \w with Unicode
const B = `(?:(?<=${W})(?!${W})|(?<!${W})(?=${W}))`; // Python's \b with Unicode
export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const QUOTES: Record<string, string> = {
	'‘': "'",
	'’': "'",
	'‚': "'",
	'‛': "'",
	'`': "'",
	'´': "'",
	'“': '"',
	'”': '"',
	'„': '"',
	'‟': '"',
	'«': '"',
	'»': '"',
	'–': '—',
	'―': '—',
	'[': '(',
	'{': '(',
	']': ')',
	'}': ')'
};

export function normalizeText(text: string): string {
	text = text.normalize('NFKC').replace(/[‘’‚‛`´“”„‟«»–―[{\]}]/g, (c) => QUOTES[c]);
	text = text.replace(/\.{3,}/g, '…');
	text = text.replace(/-{2,}|\s-\s/g, '—');
	return text.replace(/\s+/g, ' ').trim();
}

const ONES = [
	'null',
	'eins',
	'zwei',
	'drei',
	'vier',
	'fünf',
	'sechs',
	'sieben',
	'acht',
	'neun',
	'zehn',
	'elf',
	'zwölf',
	'dreizehn',
	'vierzehn',
	'fünfzehn',
	'sechzehn',
	'siebzehn',
	'achtzehn',
	'neunzehn'
];
const TENS = [
	'',
	'',
	'zwanzig',
	'dreißig',
	'vierzig',
	'fünfzig',
	'sechzig',
	'siebzig',
	'achtzig',
	'neunzig'
];

export function cardinal(n: number): string {
	if (n < 0) return 'minus ' + cardinal(-n);
	if (n < 20) return ONES[n];
	if (n < 100) {
		const ones = n % 10;
		const tens = Math.floor(n / 10);
		return (ones ? (ones === 1 ? 'ein' : ONES[ones]) + 'und' : '') + TENS[tens];
	}
	if (n < 1000) {
		const hundreds = Math.floor(n / 100);
		const rest = n % 100;
		return (hundreds === 1 ? 'ein' : ONES[hundreds]) + 'hundert' + (rest ? cardinal(rest) : '');
	}
	if (n < 1_000_000) {
		const thousands = Math.floor(n / 1000);
		const rest = n % 1000;
		return (
			(thousands === 1 ? 'ein' : cardinal(thousands)) + 'tausend' + (rest ? cardinal(rest) : '')
		);
	}
	return String(n);
}

const IRREGULAR: Record<string, string> = {
	eins: 'ers',
	drei: 'drit',
	sieben: 'sieb',
	acht: 'ach'
};

export function ordinal(n: number, ending = 'ten'): string {
	const words = cardinal(n);
	for (const [tail, stem] of Object.entries(IRREGULAR)) {
		if (n % 100 < 20 && words.endsWith(tail)) return words.slice(0, -tail.length) + stem + ending;
	}
	if (n % 100 < 20 && n % 100 !== 0) return words + ending;
	return words + 's' + ending;
}

const MONTHS = [
	'Januar',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember',
	'Jan',
	'Feb',
	'Mär',
	'Apr',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Sept',
	'Okt',
	'Nov',
	'Dez'
];
const MONTH_NAMES = MONTHS.slice(0, 12);
const ABBREVIATIONS: [string, string][] = [
	['z. B.', 'zum Beispiel'],
	['z.B.', 'zum Beispiel'],
	['d. h.', 'das heißt'],
	['d.h.', 'das heißt'],
	['u. a.', 'unter anderem'],
	['u.a.', 'unter anderem'],
	['v. a.', 'vor allem'],
	['v.a.', 'vor allem'],
	['o. Ä.', 'oder Ähnliches'],
	['o.Ä.', 'oder Ähnliches'],
	['u. U.', 'unter Umständen'],
	['u.U.', 'unter Umständen'],
	['bzw.', 'beziehungsweise'],
	['usw.', 'und so weiter'],
	['etc.', 'et cetera'],
	['ca.', 'circa'],
	['evtl.', 'eventuell'],
	['ggf.', 'gegebenenfalls'],
	['inkl.', 'inklusive'],
	['exkl.', 'exklusive'],
	['zzgl.', 'zuzüglich'],
	['vgl.', 'vergleiche'],
	['Nr.', 'Nummer'],
	['Str.', 'Straße'],
	['Tel.', 'Telefon'],
	['Dr.', 'Doktor'],
	['Prof.', 'Professor'],
	['Hr.', 'Herr'],
	['Fr.', 'Frau'],
	['St.', 'Sankt'],
	['Mio.', 'Millionen'],
	['Mrd.', 'Milliarden'],
	['Tsd.', 'Tausend'],
	['max.', 'maximal'],
	['min.', 'minimal'],
	['bspw.', 'beispielsweise'],
	['sog.', 'sogenannte'],
	['u.', 'und']
];
const UNITS: Record<string, string> = {
	km: 'Kilometer',
	m: 'Meter',
	cm: 'Zentimeter',
	mm: 'Millimeter',
	kg: 'Kilogramm',
	g: 'Gramm',
	l: 'Liter',
	ml: 'Milliliter',
	h: 'Stunden',
	min: 'Minuten',
	s: 'Sekunden',
	ms: 'Millisekunden',
	px: 'Pixel',
	pt: 'Punkt',
	MB: 'Megabyte',
	GB: 'Gigabyte',
	KB: 'Kilobyte',
	TB: 'Terabyte',
	kHz: 'Kilohertz',
	Hz: 'Hertz',
	'km/h': 'Kilometer pro Stunde'
};
const SYMBOLS: [string, string][] = [
	['%', ' Prozent'],
	['€', ' Euro'],
	['$', ' Dollar'],
	['£', ' Pfund'],
	['°C', ' Grad Celsius'],
	['°', ' Grad'],
	['&', ' und '],
	['+', ' plus '],
	['§', ' Paragraf '],
	['#', ' Nummer '],
	['@', ' at ']
];

const ABBREVIATION_RES = ABBREVIATIONS.map(
	([short, long]) =>
		[
			new RegExp(
				`(?<![\\p{L}\\p{N}_ÄÖÜäöüß])${escapeRegExp(short)}(?![\\p{L}\\p{N}_ÄÖÜäöüß])`,
				'gu'
			),
			long
		] as const
);
const ORDINAL_DATE = new RegExp(`${B}(\\d{1,2})\\.\\s?(${MONTHS.join('|')})${B}\\.?`, 'gu');
const NUMERIC_DATE = new RegExp(`${B}(\\d{1,2})\\.(\\d{1,2})\\.(\\d{2,4})?${B}`, 'gu');
const TIME = new RegExp(`${B}(\\d{1,2}):(\\d{2})(\\s?Uhr)?${B}`, 'gu');
const UNIT = new RegExp(
	`(\\d)\\s?(${Object.keys(UNITS)
		.sort((a, b) => b.length - a.length)
		.map(escapeRegExp)
		.join('|')})(?![\\p{L}\\p{N}_ÄÖÜäöüß])`,
	'gu'
);
const DIGIT_GROUP = new RegExp(`${B}(\\d{1,3}(?:\\.\\d{3})+)${B}`, 'gu');
const month = (name: string) => MONTH_NAMES.find((full) => full.startsWith(name)) ?? name;

export function normalizeDe(text: string): string {
	for (const [re, long] of ABBREVIATION_RES) text = text.replace(re, () => long);
	text = text.replace(ORDINAL_DATE, (_, d: string, m: string) => ordinal(+d) + ' ' + month(m));
	text = text.replace(NUMERIC_DATE, (all: string, d: string, m: string, y?: string) => {
		const day = +d;
		const mon = +m;
		if (!(day >= 1 && day <= 31 && mon >= 1 && mon <= 12)) return all;
		return `${ordinal(day)} ${MONTH_NAMES[mon - 1]}${y ? ' ' + y : ''}`;
	});
	text = text.replace(TIME, (all: string, h: string, m: string) => {
		const hours = +h;
		const minutes = +m;
		if (hours > 24 || minutes > 59) return all;
		return `${cardinal(hours)} Uhr` + (minutes ? ` ${cardinal(minutes)}` : '');
	});
	text = text.replace(DIGIT_GROUP, (_, g: string) => g.replaceAll('.', ''));
	text = text.replace(UNIT, (_, d: string, u: string) => d + ' ' + UNITS[u]);
	for (const [symbol, word] of SYMBOLS) text = text.replaceAll(symbol, word);
	return text.replace(/\s+/g, ' ').trim();
}
