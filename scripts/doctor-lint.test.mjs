import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { lintNode, scriptsNamedIn, untestedTooling } from './keel.mjs';

const node = (text) => ({ text, file: 'contracts/x.md', line: 1 });

describe('lintNode — nodes that no single test could prove', () => {
  test('a node naming three or more identifiers is flagged as a list of functions', () => {
    const problems = lintNode(
      node('invitations: `createInvitation`, `resendInvitation`, `deleteInvitation` and their scope checks'),
    );
    assert.equal(problems.length, 1);
    assert.match(problems[0], /3 code spans/);
  });

  test('a node quoting markers or annotations is not flagged — those describe one behaviour', () => {
    // The false positive the first draft of this heuristic produced: markers and
    // parenthesised annotations are not function names.
    assert.deepEqual(
      lintNode(node('a `- [x]` line is held, `- [ ]` open, `[~]` deferred, `[!]` broken')),
      [],
    );
    assert.deepEqual(
      lintNode(node('a `(deferred: reason)` or `(defer: reason)` annotation is captured')),
      [],
    );
  });

  test('a node over the word limit is flagged as prose rather than behaviour', () => {
    const problems = lintNode(node(Array.from({ length: 41 }, (_, i) => `word${i}`).join(' ')));
    assert.equal(problems.length, 1);
    assert.match(problems[0], /41 words/);
  });

  test('the limits are configurable, so a project can set its own grain', () => {
    assert.equal(lintNode(node('one two three'), { maxWords: 2 }).length, 1);
    assert.equal(lintNode(node('`a` and `b`'), { maxCodeSpans: 2 }).length, 1);
  });

  test('a well-formed node yields nothing', () => {
    assert.deepEqual(
      lintNode(node('rejects an expired refresh token with 401 and no session cookie')),
      [],
    );
  });

  test('a node can be flagged for both reasons at once', () => {
    const long = `${Array.from({ length: 45 }, (_, i) => `word${i}`).join(' ')} \`aa\` \`bb\` \`cc\``;
    assert.equal(lintNode(node(long)).length, 2);
  });
});

describe('scriptsNamedIn — which in-repo scripts a command runs', () => {
  test('finds the script a node command runs', () => {
    assert.deepEqual(scriptsNamedIn('node scripts/mutation-gate.mjs --base main'), [
      'scripts/mutation-gate.mjs',
    ]);
  });

  test('a command naming no script yields none, rather than guessing a filename', () => {
    assert.deepEqual(scriptsNamedIn('pnpm --filter @org/api exec jest --runInBand'), []);
    assert.deepEqual(scriptsNamedIn('nx affected -t test --base=origin/main'), []);
  });

  test('a flag that happens to end in .js is not mistaken for a script', () => {
    // `--inspect-brk.js` matches the path shape; without the leading-dash filter
    // doctor would report a nonexistent script from a real command line.
    assert.deepEqual(scriptsNamedIn('node --inspect-brk.js foo'), []);
  });

  test('several scripts in one command are all found', () => {
    assert.deepEqual(scriptsNamedIn('node a/one.mjs && node b/two.js'), ['a/one.mjs', 'b/two.js']);
  });
});

describe('untestedTooling — invariant 5, made mechanical', () => {
  const exists = () => true;

  test('a gate script nothing tests is reported with the command that runs it', () => {
    const found = untestedTooling(
      { mutation: 'node scripts/gate.mjs' },
      { exists, isTested: () => false },
    );
    assert.deepEqual(found, [{ command: 'mutation', script: 'scripts/gate.mjs' }]);
  });

  test('a gate script that is tested is not reported', () => {
    assert.deepEqual(
      untestedTooling({ mutation: 'node scripts/gate.mjs' }, { exists, isTested: () => true }),
      [],
    );
  });

  test('a script named but absent from the repo is not reported — it is not ours to test', () => {
    assert.deepEqual(
      untestedTooling(
        { test: 'node ../elsewhere/tool.mjs' },
        { exists: () => false, isTested: () => false },
      ),
      [],
    );
  });

  test('no commands at all is not an error', () => {
    assert.deepEqual(untestedTooling(undefined, { exists, isTested: () => false }), []);
  });
});
