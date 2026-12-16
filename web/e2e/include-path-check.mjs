// A path from another machine finds the file the user added (a file or a folder in the library), nothing is
// guessed between two files that fit, and a miss says what to do. Runs against the built engine (npm run build:wasm).
//   node e2e/include-path-check.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const wasmDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'calcpad-web', 'public', 'wasm');
const engine = await import(join(wasmDir, 'calcpad_wasm.js'));
engine.initSync({ module: readFileSync(join(wasmDir, 'calcpad_wasm_bg.wasm')) });

let bad = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`); if (!ok) bad++; };
const run = (content) => JSON.parse(engine.convert(JSON.stringify({ content }), false));

engine.clear_files();
engine.set_file('/Demos/lib.cpd', 'k = 5\n');
engine.set_file('/Demos/helper.cpd', 'h = 7\n');
engine.set_file('/Demos/main.cpd', '#include helper.cpd\nm = h + 1\n');

let r = run('#include D:\\Program\\Calcpad VM7.7.3\\Examples\\Demos\\lib.cpd\nk*2');
check('Windows path finds the folder file', r.errors.length === 0 && r.html.includes('= 10'), JSON.stringify(r.errors));
r = run('#include /Users/ann/calcs/Demos/LIB.CPD\nk*2');
check('macOS path, other case', r.errors.length === 0 && r.html.includes('= 10'), JSON.stringify(r.errors));
r = run('#include lib.cpd\nk*2');
check('bare name', r.errors.length === 0 && r.html.includes('= 10'), JSON.stringify(r.errors));
r = run('#include C:\\x\\main.cpd\nm');
check('nested relative include', r.errors.length === 0 && r.html.includes('= 8'), JSON.stringify(r.errors));

engine.set_file('/Other/lib.cpd', 'k = 9\n');
r = run('#include D:\\Elsewhere\\lib.cpd\nk*2');
check('two files that fit are not guessed between', r.errors.length > 0 && !r.html.includes('= 10') && !r.html.includes('= 18'));
r = run('#include D:\\Elsewhere\\Demos\\lib.cpd\nk*2');
check('the longer tail breaks the tie', r.errors.length === 0 && r.html.includes('= 10'), JSON.stringify(r.errors));

engine.clear_files();
r = run('#include D:\\Work\\none.cpd\n1');
const text = JSON.stringify(r.errors) + r.html;
check('a miss names the file and what to do', /File not found: D:\\\\Work\\\\none\.cpd/.test(text) && /add the file or its folder to the library/.test(text), text.slice(0, 300));

console.log(bad ? `${bad} failed` : 'all ok');
process.exit(bad ? 1 : 0);
