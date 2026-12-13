/**
 * Supports: indentation blocks, variables, expressions, while, for-range,
 * if/elif/else, def functions, and built-in world APIs.
 * fucking thing work
 */

export class ScriptError extends Error {
  constructor(line, message) {
    super(`Line ${line}: ${message}`);
    this.line = line;
  }
}

// Lexer & Indentation Block Builder
export function parsePythonProgram(source, unlocked = []) {
  const rawLines = source.split('\n');
  const lines = [];

  for (let i = 0; i < rawLines.length; i++) {
    const lineNum = i + 1;
    const withoutComment = rawLines[i].replace(/#.*$/, '');
    if (!withoutComment.trim()) continue;

    const leadingSpaces = withoutComment.match(/^ */)[0].length;
    if (leadingSpaces % 2 !== 0 && leadingSpaces % 4 !== 0) {
      throw new ScriptError(lineNum, 'Use consistent 2-space or 4-space indentation.');
    }
    lines.push({
      lineNum,
      indent: leadingSpaces,
      text: withoutComment.trim(),
    });
  }

  let cursor = 0;

  function parseBlock(expectedIndent) {
    const stmts = [];
    while (cursor < lines.length) {
      const current = lines[cursor];
      if (current.indent < expectedIndent) break;
      if (current.indent > expectedIndent) {
        throw new ScriptError(current.lineNum, 'Unexpected indentation.');
      }

      const { lineNum, text } = current;
      cursor++;

      // Function definition: def foo():
      if (text.startsWith('def ')) {
        if (!unlocked.includes('functions')) {
          throw new ScriptError(lineNum, 'Unlock `def` Functions in the Tech Tree first!');
        }
        const match = text.match(/^def\s+([a-zA-Z_]\w*)\s*\(\s*\)\s*:$/);
        if (!match) {
          throw new ScriptError(lineNum, 'Syntax: def function_name():');
        }
        const nextIndent = cursor < lines.length ? lines[cursor].indent : expectedIndent + 4;
        if (nextIndent <= expectedIndent) {
          throw new ScriptError(lineNum, 'Expected indented block after def.');
        }
        const body = parseBlock(nextIndent);
        stmts.push({ type: 'DEF', name: match[1], body, lineNum });
        continue;
      }

      // While loop: while cond:
      if (text.startsWith('while ')) {
        if (!unlocked.includes('while_loop')) {
          throw new ScriptError(lineNum, 'Unlock `while` Loops in the Tech Tree first!');
        }
        if (!text.endsWith(':')) {
          throw new ScriptError(lineNum, 'Expected ":" at end of while statement.');
        }
        const condExpr = text.slice(6, -1).trim();
        const nextIndent = cursor < lines.length ? lines[cursor].indent : expectedIndent + 4;
        if (nextIndent <= expectedIndent) {
          throw new ScriptError(lineNum, 'Expected indented block after while.');
        }
        const body = parseBlock(nextIndent);
        stmts.push({ type: 'WHILE', condExpr, body, lineNum });
        continue;
      }

      // For range loop: for i in range(n):
      if (text.startsWith('for ')) {
        const match = text.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\((.+)\)\s*:$/);
        if (!match) {
          throw new ScriptError(lineNum, 'Syntax: for i in range(count):');
        }
        const nextIndent = cursor < lines.length ? lines[cursor].indent : expectedIndent + 4;
        if (nextIndent <= expectedIndent) {
          throw new ScriptError(lineNum, 'Expected indented block after for.');
        }
        const body = parseBlock(nextIndent);
        stmts.push({ type: 'FOR_RANGE', varName: match[1], countExpr: match[2], body, lineNum });
        continue;
      }

      // If / Elif / Else chain
      if (text.startsWith('if ')) {
        if (!unlocked.includes('conditionals')) {
          throw new ScriptError(lineNum, 'Unlock `if / elif / else` in the Tech Tree first!');
        }
        if (!text.endsWith(':')) {
          throw new ScriptError(lineNum, 'Expected ":" at end of if statement.');
        }
        const branches = [];
        const condExpr = text.slice(3, -1).trim();
        const nextIndent = cursor < lines.length ? lines[cursor].indent : expectedIndent + 4;
        if (nextIndent <= expectedIndent) {
          throw new ScriptError(lineNum, 'Expected indented block after if.');
        }
        branches.push({ condExpr, body: parseBlock(nextIndent), lineNum });

        while (cursor < lines.length && lines[cursor].indent === expectedIndent) {
          const peek = lines[cursor];
          if (peek.text.startsWith('elif ')) {
            if (!peek.text.endsWith(':')) {
              throw new ScriptError(peek.lineNum, 'Expected ":" after elif.');
            }
            cursor++;
            const elifCond = peek.text.slice(5, -1).trim();
            const bIndent = cursor < lines.length ? lines[cursor].indent : expectedIndent + 4;
            branches.push({ condExpr: elifCond, body: parseBlock(bIndent), lineNum: peek.lineNum });
          } else if (peek.text === 'else:') {
            cursor++;
            const bIndent = cursor < lines.length ? lines[cursor].indent : expectedIndent + 4;
            branches.push({ condExpr: 'True', body: parseBlock(bIndent), lineNum: peek.lineNum });
            break;
          } else {
            break;
          }
        }
        stmts.push({ type: 'IF_CHAIN', branches, lineNum });
        continue;
      }

      // Variable assignment: x = expr (not ==)
      const assignMatch = text.match(/^([a-zA-Z_]\w*)\s*=\s*(?!=)(.+)$/);
      if (assignMatch) {
        stmts.push({
          type: 'ASSIGN',
          varName: assignMatch[1],
          expr: assignMatch[2].trim(),
          lineNum,
        });
        continue;
      }

      // Expression / function call statement
      stmts.push({ type: 'EXPR', expr: text, lineNum });
    }
    return stmts;
  }

  return parseBlock(0);
}

// Safe Expression Evaluator
function evalPythonExpr(expr, scope, builtins, lineNum) {
  const translated = expr
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null')
    .replace(/\band\b/g, '&&')
    .replace(/\bor\b/g, '||')
    .replace(/\bnot\b/g, '!');

  if (/[;{}[\]`$\\]|window|document|globalThis|eval|Function|fetch/.test(translated)) {
    throw new ScriptError(lineNum, `Disallowed token in expression: "${expr}"`);
  }

  const context = { ...builtins, ...scope };
  const keys = Object.keys(context);
  const vals = Object.values(context);

  try {
    const fn = new Function(...keys, `"use strict"; return (${translated});`);
    return fn(...vals);
  } catch (err) {
    throw new ScriptError(lineNum, `Invalid expression "${expr}" (${err.message})`);
  }
}

// Generator-based Step Virtual Machine (yields 1 world tick per physical action)
export function* createVmGenerator(ast, hooks) {
  const globalScope = {};
  const functions = {};
  let opsSinceLastYield = 0;

  function guardInfiniteLoop(lineNum) {
    opsSinceLastYield++;
    if (opsSinceLastYield > 500) {
      throw new ScriptError(
        lineNum,
        'Infinite loop detected (>500 operations without a move/harvest/smelt/cook/bank action).'
      );
    }
  }

  const builtins = {
    get_tile: () => hooks.getTile(),
    count: (item) => hooks.countItem(item),
    bag_full: () => hooks.isBagFull(),
    get_x: () => hooks.getPos().x,
    get_y: () => hooks.getPos().y,
    print: (msg) => hooks.log(String(msg)),
  };

  function* execBlock(stmts, localScope) {
    for (const stmt of stmts) {
      guardInfiniteLoop(stmt.lineNum);

      if (stmt.type === 'DEF') {
        functions[stmt.name] = stmt.body;
        continue;
      }

      if (stmt.type === 'ASSIGN') {
        localScope[stmt.varName] = evalPythonExpr(stmt.expr, localScope, builtins, stmt.lineNum);
        continue;
      }

      if (stmt.type === 'IF_CHAIN') {
        for (const branch of stmt.branches) {
          const cond = evalPythonExpr(branch.condExpr, localScope, builtins, branch.lineNum);
          if (cond) {
            yield* execBlock(branch.body, localScope);
            break;
          }
        }
        continue;
      }

      if (stmt.type === 'FOR_RANGE') {
        const limit = Number(evalPythonExpr(stmt.countExpr, localScope, builtins, stmt.lineNum));
        for (let i = 0; i < limit; i++) {
          guardInfiniteLoop(stmt.lineNum);
          localScope[stmt.varName] = i;
          yield* execBlock(stmt.body, localScope);
        }
        continue;
      }

      if (stmt.type === 'WHILE') {
        while (evalPythonExpr(stmt.condExpr, localScope, builtins, stmt.lineNum)) {
          guardInfiniteLoop(stmt.lineNum);
          yield* execBlock(stmt.body, localScope);
        }
        continue;
      }

      if (stmt.type === 'EXPR') {
        // Check user-defined zero-arg function call
        const userFnMatch = stmt.expr.match(/^([a-zA-Z_]\w*)\s*\(\s*\)$/);
        if (userFnMatch && functions[userFnMatch[1]]) {
          yield* execBlock(functions[userFnMatch[1]], { ...localScope });
          continue;
        }

        // Check world-ticking actions
        const moveMatch = stmt.expr.match(/^move\((.+)\)$/);
        if (moveMatch) {
          const dir = evalPythonExpr(moveMatch[1], localScope, builtins, stmt.lineNum);
          opsSinceLastYield = 0;
          yield { lineNum: stmt.lineNum, action: { type: 'MOVE', dir } };
          continue;
        }

        if (/^harvest\(\s*\)$/.test(stmt.expr)) {
          opsSinceLastYield = 0;
          yield { lineNum: stmt.lineNum, action: { type: 'HARVEST' } };
          continue;
        }

        if (/^smelt\(\s*\)$/.test(stmt.expr)) {
          opsSinceLastYield = 0;
          yield { lineNum: stmt.lineNum, action: { type: 'SMELT' } };
          continue;
        }

        if (/^cook\(\s*\)$/.test(stmt.expr)) {
          opsSinceLastYield = 0;
          yield { lineNum: stmt.lineNum, action: { type: 'COOK' } };
          continue;
        }

        if (/^bank\(\s*\)$/.test(stmt.expr)) {
          opsSinceLastYield = 0;
          yield { lineNum: stmt.lineNum, action: { type: 'BANK' } };
          continue;
        }

        if (
          userFnMatch &&
          !['harvest', 'smelt', 'cook', 'bank', 'bag_full', 'get_tile', 'get_x', 'get_y'].includes(
            userFnMatch[1]
          )
        ) {
          throw new ScriptError(stmt.lineNum, `Unknown function "${userFnMatch[1]}()".`);
        }

        // Pure helper expression like print("hello")
        evalPythonExpr(stmt.expr, localScope, builtins, stmt.lineNum);
      }
    }
  }

  yield* execBlock(ast, globalScope);
}
