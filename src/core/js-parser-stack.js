/**
 * JSParser - 스택 기반 JavaScript 파서
 */
class JSParser {
  constructor(ruleEngine, config) {
    this.ruleEngine = ruleEngine;
    this.config = config.jsParsing;
  }

  parse(scripts, events) {
    const functions = [];
    const calls = [];
    const handlerNames = new Set(events.map(e => e.handler));

    for (const script of scripts) {
      const foundFunctions = this.findFunctions(script.content, handlerNames);
      functions.push(...foundFunctions);

      for (const func of foundFunctions) {
        const flow = this.parseFunction(func.body, func.name);
        calls.push(...flow);
      }
    }

    return { functions, calls };
  }

  findFunctions(code, targetNames) {
    const functions = [];
    for (const pattern of this.config.functionPatterns) {
      const regex = new RegExp(pattern, 'g');
      let match;
      while ((match = regex.exec(code)) !== null) {
        const funcName = match[1];
        if (!targetNames.has(funcName)) continue;
        
        const bodyStart = code.indexOf('{', match.index);
        if (bodyStart === -1) continue;
        
        const body = this.extractFunctionBody(code, bodyStart);
        functions.push({ name: funcName, body, startIndex: match.index });
      }
    }
    return functions;
  }

  extractFunctionBody(code, startIndex) {
    let depth = 0, i = startIndex;
    while (i < code.length) {
      if (code[i] === '{') depth++;
      if (code[i] === '}') {
        depth--;
        if (depth === 0) return code.substring(startIndex + 1, i);
      }
      i++;
    }
    return '';
  }

  parseFunction(code, caller) {
    const tokens = [];
    const stack = [];
    let i = 0;

    while (i < code.length) {
      // if문 감지
      const ifMatch = /\bif\s*\(/.exec(code.substring(i));
      if (ifMatch && ifMatch.index === 0) {
        const result = this.parseIf(code, i, stack, caller);
        if (result.token) tokens.push(result.token);
        i = result.nextPos;
        continue;
      }

      // switch문 감지
      const switchMatch = /\bswitch\s*\(/.exec(code.substring(i));
      if (switchMatch && switchMatch.index === 0) {
        const result = this.parseSwitch(code, i, stack, caller);
        if (result.token) tokens.push(result.token);
        i = result.nextPos;
        continue;
      }

      // for문 감지
      const forMatch = /\bfor\s*\(/.exec(code.substring(i));
      if (forMatch && forMatch.index === 0) {
        const result = this.parseLoop(code, i, 'for', stack, caller);
        if (result.token) tokens.push(result.token);
        i = result.nextPos;
        continue;
      }

      // while문 감지
      const whileMatch = /\bwhile\s*\(/.exec(code.substring(i));
      if (whileMatch && whileMatch.index === 0) {
        const result = this.parseLoop(code, i, 'while', stack, caller);
        if (result.token) tokens.push(result.token);
        i = result.nextPos;
        continue;
      }

      // 함수 호출 감지
      const callMatch = /\b([a-zA-Z_$][\w.$]*)\s*\(/.exec(code.substring(i));
      if (callMatch && callMatch.index === 0) {
        const funcName = callMatch[1];
        const rule = this.ruleEngine.matchFunctionCall(funcName);
        
        if (rule && rule.includeInDiagram) {
          tokens.push({
            name: funcName,
            category: rule.category,
            color: rule.color,
            position: i,
            caller,
            stackDepth: stack.length,
            inIfBranch: stack.length > 0 && stack[stack.length - 1].type === 'if'
          });
        }
        i += callMatch[0].length;
        continue;
      }

      i++;
    }

    return tokens;
  }

  parseIf(code, startPos, stack, caller) {
    const condStart = code.indexOf('(', startPos);
    const condEnd = this.findMatchingParen(code, condStart);
    const condition = code.substring(condStart + 1, condEnd);
    
    // 조건식에서 함수 추출
    const funcMatch = /([a-zA-Z_$][\w.$]*)\s*\(/.exec(condition);
    if (!funcMatch) return { nextPos: condEnd + 1 };
    
    const funcName = funcMatch[1];
    const rule = this.ruleEngine.matchFunctionCall(funcName);
    if (!rule || !rule.includeInDiagram) return { nextPos: condEnd + 1 };

    const blockStart = code.indexOf('{', condEnd);
    if (blockStart === -1) return { nextPos: condEnd + 1 };
    
    const blockEnd = this.findMatchingBrace(code, blockStart);
    if (blockEnd === -1) return { nextPos: condEnd + 1 };

    // if 블록 내부에 함수 호출이 있는지 확인
    const ifBlock = code.substring(blockStart + 1, blockEnd);
    const hasCalls = this.hasFunction Calls(ifBlock);
    
    if (!hasCalls) return { nextPos: blockEnd + 1 };

    // else 확인
    const hasElse = /^\s*else\s*\{/.test(code.substring(blockEnd + 1));

    const token = {
      name: funcName,
      category: rule.category,
      color: rule.color,
      position: startPos,
      caller,
      controlType: 'if',
      hasElse,
      stackDepth: stack.length
    };

    stack.push({ type: 'if', pos: startPos });
    
    return { token, nextPos: blockEnd + 1 };
  }

  parseSwitch(code, startPos, stack, caller) {
    const condStart = code.indexOf('(', startPos);
    const condEnd = this.findMatchingParen(code, condStart);
    const blockStart = code.indexOf('{', condEnd);
    if (blockStart === -1) return { nextPos: condEnd + 1 };
    
    const blockEnd = this.findMatchingBrace(code, blockStart);
    if (blockEnd === -1) return { nextPos: condEnd + 1 };

    const switchBlock = code.substring(blockStart, blockEnd);
    const hasCalls = this.hasFunctionCalls(switchBlock);
    
    if (!hasCalls) return { nextPos: blockEnd + 1 };

    const token = {
      name: 'switch',
      category: 'switch',
      color: '#8b5cf6',
      position: startPos,
      caller,
      controlType: 'switch',
      stackDepth: stack.length
    };

    return { token, nextPos: blockEnd + 1 };
  }

  parseLoop(code, startPos, type, stack, caller) {
    const parenStart = code.indexOf('(', startPos);
    const parenEnd = this.findMatchingParen(code, parenStart);
    const blockStart = code.indexOf('{', parenEnd);
    if (blockStart === -1) return { nextPos: parenEnd + 1 };
    
    const blockEnd = this.findMatchingBrace(code, blockStart);
    if (blockEnd === -1) return { nextPos: parenEnd + 1 };

    const loopBlock = code.substring(blockStart, blockEnd);
    const hasCalls = this.hasFunctionCalls(loopBlock);
    
    if (!hasCalls) return { nextPos: blockEnd + 1 };

    const token = {
      name: `${type} 반복`,
      category: 'loop',
      color: '#06b6d4',
      position: startPos,
      caller,
      controlType: type,
      stackDepth: stack.length
    };

    return { token, nextPos: blockEnd + 1 };
  }

  hasFunctionCalls(block) {
    const callPattern = /\b([a-zA-Z_$][\w.$]*)\s*\(/g;
    let match;
    while ((match = callPattern.exec(block)) !== null) {
      const name = match[1];
      if (['if', 'for', 'while', 'switch', 'function', 'return'].includes(name)) continue;
      const rule = this.ruleEngine.matchFunctionCall(name);
      if (rule && rule.includeInDiagram) return true;
    }
    return false;
  }

  findMatchingParen(code, start) {
    let depth = 0;
    for (let i = start; i < code.length; i++) {
      if (code[i] === '(') depth++;
      else if (code[i] === ')') {
        depth--;
        if (depth === 0) return i;
      }
    }
    return -1;
  }

  findMatchingBrace(code, start) {
    let depth = 0;
    for (let i = start; i < code.length; i++) {
      if (code[i] === '{') depth++;
      else if (code[i] === '}') {
        depth--; 
        if (depth === 0) return i;
      }
    }
    return -1;
  }
}
