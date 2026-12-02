// Checks the OKF v0.3 rules that matter for this bundle: frontmatter parses as YAML with a type,
// reserved files have no frontmatter (except the root index), log dates are ISO, links resolve.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';

/** @type {(text: string) => Record<string, unknown> | null} */
const parse = (text) => {
	const value = /** @type {unknown} */ (parseYaml(text));
	return value && typeof value === 'object' ? /** @type {Record<string, unknown>} */ (value) : null;
};
const root = process.argv[2];
/** @type {(d: string) => string[]} */
const files = (d) =>
	readdirSync(d).flatMap((f) =>
		statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.md') ? [join(d, f)] : []
	);
const problems = [];
for (const p of files(root)) {
	const rel = relative(root, p),
		text = readFileSync(p, 'utf8'),
		name = rel.split('/').at(-1);
	const front = text.startsWith('---\n') ? text.split('---\n')[1] : null;
	if (name === 'index.md' || name === 'log.md') {
		if (front !== null && rel !== 'index.md')
			problems.push(`${rel}: reserved file with frontmatter`);
		if (name === 'log.md' && !/^## \d{4}-\d{2}-\d{2}$/m.test(text))
			problems.push(`${rel}: no ISO date heading`);
		if (rel === 'index.md' && parse(front ?? '')?.okf_version !== '0.3')
			problems.push('index.md: okf_version');
	} else if (front === null) problems.push(`${rel}: no frontmatter`);
	else {
		const data = parse(front);
		if (!data?.type) problems.push(`${rel}: no type`);
		if (!['draft', 'stable', 'deprecated'].includes(String(data?.status)))
			problems.push(`${rel}: status`);
	}
	for (const [, target] of text.matchAll(/\]\(([^)#\s]+)/g)) {
		if (/^[a-z]+:/.test(target)) continue;
		// Relative links only: GitHub reads a leading / as the repository root, not the bundle root.
		if (target.startsWith('/')) problems.push(`${rel}: link ${target} must be relative`);
		else if (!existsSync(join(dirname(p), target))) problems.push(`${rel}: broken link ${target}`);
	}
}
console.log(problems.length ? problems : `OKF check ok (${files(root).length} files)`);
