import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let temporary;
try {
  if (process.argv.length !== 3) throw new Error('Usage: npm run physics:validate -- path/to/measurements.json');
  const dataset = JSON.parse(await readFile(resolve(process.argv[2]), 'utf8'));
  // Use the installed TypeScript compiler, avoiding a second physics implementation
  // or a new runtime dependency. Temporary output is removed on success and failure.
  temporary = await mkdtemp(join(tmpdir(), 'cueline-validation-'));
  for (const name of ['engine', 'physics', 'contacts', 'supportedCloth', 'simulation', 'physicsValidation']) {
    const source = (await readFile(join(root, 'src', `${name}.ts`), 'utf8')).replace(/from '(\.\/\w+)'/g, "from '$1.mjs'");
    const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
    await writeFile(join(temporary, `${name}.mjs`), compiled);
  }
  const { evaluatePhysicsDataset } = await import(pathToFileURL(join(temporary, 'physicsValidation.mjs')).href);
  const report = evaluatePhysicsDataset(dataset);
  console.log(JSON.stringify(report, null, 2));
  console.error(`Source: ${report.source.kind}. ${report.source.description}`);
  if (!Object.keys(report.limits).length) console.error('No error limits supplied; passed checks completeness and event presence only.');
  for (const result of report.results) {
    const position = result.position ? `${(result.position.maxM * 1000).toFixed(3)} mm max / ${(result.position.rmseM * 1000).toFixed(3)} mm RMSE` : 'no position observations';
    const timing = result.eventTime ? `${(result.eventTime.maxS * 1000).toFixed(3)} ms max` : 'no matched event observations';
    console.error(`${result.id}: ${result.passed ? 'PASS' : 'FAIL'}; ${position}; ${timing}`);
  }
  process.exitCode = report.passed ? 0 : 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  if (temporary) await rm(temporary, { recursive: true, force: true });
}
