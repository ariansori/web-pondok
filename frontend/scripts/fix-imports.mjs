import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, sep } from 'node:path';

const ROOT = process.cwd();
const DIRS = ['app', 'components', 'lib'];
const WRITE = process.argv.includes('--write');

// cocok dengan: from '../x'  |  import '../x'  |  import('../x')
const IMPORT_RE = /(from\s+|import\s*\(\s*|import\s+)(['"])(\.\.(?:\/[^'"]*)?)\2/g;

function* walk(dir) {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) {
            if (name !== 'node_modules' && name !== '.next') yield* walk(full);
        } else if (/\.(ts|tsx)$/.test(name)) {
            yield full;
        }
    }
}

let changedFiles = 0;
let changedImports = 0;

for (const dir of DIRS) {
    for (const file of walk(join(ROOT, dir))) {
        const src = readFileSync(file, 'utf8');
        const out = src.replace(IMPORT_RE, (_m, prefix, quote, spec) => {
            const target = relative(ROOT, resolve(dirname(file), spec)).split(sep).join('/');
            changedImports++;
            return `${prefix}${quote}@/${target}${quote}`;
        });
        if (out !== src) {
            changedFiles++;
            console.log(`${WRITE ? 'fixed' : 'would fix'}: ${relative(ROOT, file)}`);
            if (WRITE) writeFileSync(file, out);
        }
    }
}

console.log(`\n${changedImports} import di ${changedFiles} file${WRITE ? ' diubah.' : ' (dry run, belum ditulis).'}`);