import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function loadTsModule(relPath, cache = new Map()) {
  const fullPath = path.resolve(relPath);
  if (cache.has(fullPath)) return cache.get(fullPath);

  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;

  const mod = { exports: {} };
  cache.set(fullPath, mod.exports);

  const localRequire = (specifier) => {
    if (specifier.startsWith('.')) {
      const base = path.resolve(path.dirname(fullPath), specifier);
      const candidates = [base + '.ts', base + '.tsx', path.join(base, 'index.ts')];
      for (const c of candidates) {
        if (fs.existsSync(c)) return loadTsModule(c, cache);
      }
    }
    throw new Error(`Unexpected import "${specifier}" from ${relPath}`);
  };

  vm.runInNewContext(transpiled, { exports: mod.exports, module: mod, require: localRequire, console });
  cache.set(fullPath, mod.exports);
  return mod.exports;
}

const formatter = loadTsModule('src/lib/psychometricPromptFormatter.ts');

test('YSQ-S3: respostas negativas (1 e 2) nunca entram na seção de confirmados nem ativam esquemas', () => {
  const answers = {};
  for (let i = 1; i <= 90; i++) answers[i] = 1; // paciente nega tudo
  answers[1] = 6; // confirma apenas 1 item

  const { activeSchemasText, answersText } = formatter.formatYsqForAi(answers);

  assert.match(activeSchemasText, /Nenhum esquema atingiu ativação alta/);
  assert.match(activeSchemasText, /\[AUSENTE\/BAIXO\]/);

  const confirmedSection = answersText.split('>>> ITENS PARCIALMENTE ENDOSADOS')[0];
  const deniedSection = answersText.split('>>> ITENS NEGADOS / REJEITADOS PELO PACIENTE')[1];

  assert.match(confirmedSection, /Item 1 \[.*\] \| Nota 6\/6/);
  assert.doesNotMatch(confirmedSection, /Item 2 \[/);
  assert.match(deniedSection, /Item 2 \[.*\] \| Nota 1\/6/);
});

test('IHS: resposta A em item invertido (ex: Item 9 "Evito palestras") é FORÇA, não déficit', () => {
  const answers = {
    1: 'E', // direto + E => 4/4 FORÇA
    9: 'A', // invertido + A ("Nunca evito") => 4/4 FORÇA
    18: 'A', // invertido + A ("Nunca reajo de forma agressiva") => 4/4 FORÇA
    3: 'A', // direto + A ("Nunca agradeço elogio") => 0/4 DÉFICIT
    23: 'E' // invertido + E ("Sempre evito perguntar") => 0/4 DÉFICIT
  };

  assert.equal(formatter.scoreIhsItem(9, 'A').adjustedScore, 4);
  assert.equal(formatter.scoreIhsItem(18, 'A').adjustedScore, 4);
  assert.equal(formatter.scoreIhsItem(3, 'A').adjustedScore, 0);
  assert.equal(formatter.scoreIhsItem(23, 'E').adjustedScore, 0);

  const out = formatter.formatIhsForAi(answers);
  const deficitsSection = out.split('>>> ITENS INTERMEDIÁRIOS')[0].split('>>> DÉFICITS / DIFICULDADES REAIS')[1];
  const strengthsSection = out.split('>>> FORÇAS / HABILIDADES PRESERVADAS')[1];

  assert.match(strengthsSection, /Item 9 \| Resposta A .*NEGOU esta dificuldade\/evitação => REPERTÓRIO SAUDÁVEL \(FORÇA\)/);
  assert.match(strengthsSection, /Item 18 \| Resposta A .*NEGOU esta dificuldade\/evitação => REPERTÓRIO SAUDÁVEL \(FORÇA\)/);
  assert.match(strengthsSection, /Item 1 \| Resposta E .*CONFIRMOU realizar esta habilidade/);
  assert.doesNotMatch(deficitsSection, /Item 9 \|/);
  assert.doesNotMatch(deficitsSection, /Item 18 \|/);

  assert.match(deficitsSection, /Item 3 \| Resposta A .*NEGOU realizar esta habilidade .*DÉFICIT/);
  assert.match(deficitsSection, /Item 23 \| Resposta E .*CONFIRMOU esta dificuldade\/evitação => DÉFICIT/);
});

test('IHP-PR: respostas negativas (1 e 2) ficam exclusivamente em DÉFICITS e notas 4 e 5 exclusivamente em FORÇAS', () => {
  const answers = {};
  for (let i = 1; i <= 172; i++) answers[i] = 1;
  answers[1] = 5;
  answers[20] = 4;

  const { quantitativeSummary, rawAnswersSummary } = formatter.formatIhpForAi(answers);

  assert.match(quantitativeSummary, /Deficitário/);
  const deficitsSection = rawAnswersSummary.split('>>> ITENS REGULARES')[0].split('>>> ITENS NEGADOS PELO PACIENTE / DÉFICITS')[1];
  const strengthsSection = rawAnswersSummary.split('>>> ITENS CONFIRMADOS PELO PACIENTE / FORÇAS')[1];

  assert.match(strengthsSection, /Item 1 \[.*\] \| Nota 5\/5/);
  assert.match(strengthsSection, /Item 20 \[.*\] \| Nota 4\/5/);
  assert.doesNotMatch(strengthsSection, /Item 2 \[/);
  assert.match(deficitsSection, /Item 2 \[.*\] \| Nota 1\/5/);
});
