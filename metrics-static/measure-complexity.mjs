import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const require = createRequire(import.meta.url);
const rows = [];
function functionName(node) {
  if (node.id?.name) return node.id.name;
  const p = node.parent;
  if (p?.type === 'VariableDeclarator') return p.id.name;
  if (p?.key) {
    const object = p.parent?.parent;
    const owner = object?.type === 'VariableDeclarator' ? `${object.id.name}.` : '';
    return owner + (p.key.name ?? p.key.value ?? '<computed>');
  }
  return `<callback@${node.loc.start.line}:${node.loc.start.column + 1}>`;
}
const inventory = {
  meta: { schema: [] },
  create(context) {
    const stack = [];
    const source = context.sourceCode;
    function decision(node) {
      stack.at(-1).decisions.push({
        type: node.type, operator: node.operator ?? null,
        line: node.loc.start.line, column: node.loc.start.column + 1,
        code: source.getText(node).replace(/\s+/g, ' ').slice(0, 180),
      });
    }
    return {
      onCodePathStart(codePath, node) { stack.push({ codePath, node, decisions: [] }); },
      CatchClause: decision, ConditionalExpression: decision, LogicalExpression: decision,
      ForStatement: decision, ForInStatement: decision, ForOfStatement: decision,
      IfStatement: decision, WhileStatement: decision, DoWhileStatement: decision,
      AssignmentPattern: decision,
      SwitchCase(node) { if (node.test) decision(node); },
      AssignmentExpression(node) { if (['&&=', '||=', '??='].includes(node.operator)) decision(node); },
      MemberExpression(node) { if (node.optional) decision(node); },
      CallExpression(node) { if (node.optional) decision(node); },
      onCodePathEnd(codePath, node) {
        const current = stack.pop();
        if (codePath.origin !== 'function') return;
        rows.push({
          file: path.relative(root, context.filename).replaceAll('\\', '/'),
          name: functionName(node), line: node.loc.start.line, endLine: node.loc.end.line,
          predicates: current.decisions.length, vg: current.decisions.length + 1,
          decisions: current.decisions.sort((a, b) => a.line - b.line || a.column - b.column),
        });
      },
    };
  },
};
const eslint = new ESLint({
  cwd: root, overrideConfigFile: true,
  overrideConfig: [{
    files: ['backend/src/**/*.ts'],
    languageOptions: { parser: tseslint.parser, ecmaVersion: 2022, sourceType: 'module' },
    plugins: { audit: { rules: { inventory } }, '@typescript-eslint': tseslint.plugin },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: { 'audit/inventory': 'warn', complexity: ['warn', { max: 0, variant: 'classic' }] },
  }],
});
const results = await eslint.lintFiles(['backend/src/**/*.ts']);
for (const result of results) {
  const other = result.messages.filter(m => m.ruleId !== 'complexity');
  if (other.length) throw new Error(`No se pudo analizar ${result.filePath}: ${JSON.stringify(other)}`);
  const file = path.relative(root, result.filePath).replaceAll('\\', '/');
  const actual = rows.filter(r => r.file === file).map(r => r.vg).sort((a, b) => a - b);
  const oracle = result.messages.map(m => Number(m.message.match(/complexity of (\d+)/)[1])).sort((a, b) => a - b);
  if (JSON.stringify(actual) !== JSON.stringify(oracle)) throw new Error(`Desacuerdo con ESLint en ${file}`);
}
rows.sort((a, b) => b.vg - a.vg || a.file.localeCompare(b.file) || a.line - b.line);
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const report = {
  generatedAt: new Date().toISOString(), commit, node: process.version,
  eslint: require('eslint/package.json').version,
  scope: 'backend/src/**/*.ts; callbacks medidos por separado; excluye shared, seeds, tests, web y móvil',
  policy: 'ESLint classic: if, ternario, operadores lógicos, bucles, catch, case no default, parámetros por defecto, asignación lógica y segmentos opcionales. Base 1 por función.',
  crossCheck: 'Coinciden número de funciones y multiconjunto de V(G) por archivo con la regla complexity de ESLint; no es una validación independiente del CFG.',
  files: results.length, functions: rows.length, rows,
};
const out = path.join(here, 'reports');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'complexity.json'), JSON.stringify(report, null, 2) + '\n');
fs.writeFileSync(path.join(out, 'eslint-complexity.json'), JSON.stringify(results.map(({ filePath, messages }) => ({ file: path.relative(root, filePath).replaceAll('\\', '/'), messages })), null, 2) + '\n');
let md = `# Inventario de complejidad ciclomática\n\nCommit: \`${commit}\`. Node ${process.version}; ESLint ${report.eslint}.\n\n${report.scope}.\n\n## Método\n\n${report.policy}\n\nSe calcula V(G) = decisiones + 1. ${report.crossCheck}\n\nEl umbral 0 permite inventariar todas las funciones: estas advertencias de medición **no son un conteo de defectos**. Los grafos con E y N y la demostración de caminos independientes están pendientes. El conteo depende de la política declarada; contar solo if/bucles produciría otros valores.\n\nArchivos: ${report.files}. Funciones: ${report.functions}.\n\n## Clasificación\n\n| Función | Archivo | Línea | Decisiones | V(G) |\n|---|---|---:|---:|---:|\n`;
for (const r of rows) md += `| ${r.name} | ${r.file} | ${r.line} | ${r.predicates} | ${r.vg} |\n`;
md += '\n## Predicados de las tres primeras funciones\n';
for (const r of rows.slice(0, 3)) {
  md += `\n### ${r.name}: V(G) = ${r.predicates} + 1 = ${r.vg}\n\n${r.file}:${r.line}\n\n| Predicado | Línea | Tipo | Código (fragmento) |\n|---|---:|---|---|\n`;
  r.decisions.forEach((d, i) => { md += `| P${i + 1} | ${d.line} | ${d.type} ${d.operator ?? ''} | \`${d.code.replaceAll('|', '&#124;').replaceAll('`', "'")}\` |\n`; });
}
fs.writeFileSync(path.join(out, 'complexity.md'), md);
console.log(JSON.stringify({ files: report.files, functions: report.functions, top: rows.slice(0, 10).map(({ decisions, ...r }) => r) }, null, 2));
