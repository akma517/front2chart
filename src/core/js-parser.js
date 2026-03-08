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
        const flow = this.parseWithStack(func.body, func.name);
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
        
        const body = this.extractBody(code, bodyStart);
        functions.push({ name: funcName, body });
      }
    }
    return functions;
  }

  extractBody(code, start) {
    let depth = 0, i = start;
    while (i < code.length) {
      if (code[i] === '{') depth++;
      if (code[i] === '}') {
        depth--;
        if (depth === 0) return code.substring(start + 1, i);
      }
      i++;
    }
    return '';
  }

  parseWithStack(code, caller) {
    const result = [];
    const stack = [];
    let i = 0;

    while (i < code.length) {
      const char = code[i];

      // if문
      if (code.substring(i).match(/^\s*if\s*\(/)) {
        const parsed = this.parseIf(code, i, stack, caller);
        if (parsed.calls) {
          console.log('parseIf result:', parsed.calls);
          result.push(...parsed.calls);
        }
        i = parsed.end;
        // if문 뒤 코드 계속 파싱
        continue;
      }

      // switch문
      if (code.substring(i).match(/^\s*switch\s*\(/)) {
        const parsed = this.parseSwitch(code, i, stack, caller);
        if (parsed.calls) result.push(...parsed.calls);
        i = parsed.end;
        continue;
      }

      // for문
      if (code.substring(i).match(/^\s*for\s*\(/)) {
        const parsed = this.parseLoop(code, i, 'for', stack, caller);
        if (parsed.calls) result.push(...parsed.calls);
        i = parsed.end;
        continue;
      }

      // while문
      if (code.substring(i).match(/^\s*while\s*\(/)) {
        const parsed = this.parseLoop(code, i, 'while', stack, caller);
        if (parsed.calls) result.push(...parsed.calls);
        i = parsed.end;
        continue;
      }

      // 함수 호출
      const callMatch = code.substring(i).match(/^([a-zA-Z_$][\w.$]*)\s*\(/);
      if (callMatch) {
        const name = callMatch[1];
        if (!['if', 'for', 'while', 'switch', 'function', 'return'].includes(name)) {
          const rule = this.ruleEngine.matchFunctionCall(name);
          if (rule && rule.includeInDiagram) {
            const call = {
              name,
              category: rule.category,
              color: rule.color,
              position: i,
              caller,
              inIfBlock: stack.some(s => s.type === 'if')
            };
            console.log('Direct function call:', call);
            result.push(call);
          }
        }
      }

      i++;
    }

    console.log('parseWithStack final result:', result);
    return result;
  }

  parseIf(code, start, stack, caller) {
    const calls = [];
    
    // 조건식 추출
    const condStart = code.indexOf('(', start);
    const condEnd = this.findParen(code, condStart);
    const condition = code.substring(condStart + 1, condEnd).trim();
    
    // 조건식의 함수와 부정 연산자 확인
    const condFunc = condition.match(/([a-zA-Z_$][\w.$]*)\s*\(/);
    let ifConditionCall = null;
    let isNegated = false;
    
    if (condFunc) {
      const name = condFunc[1];
      const rule = this.ruleEngine.matchFunctionCall(name);
      if (rule && rule.includeInDiagram) {
        // 함수 앞에 ! 연산자가 있는지 확인
        const beforeFunc = condition.substring(0, condFunc.index).trim();
        isNegated = beforeFunc.endsWith('!');
        
        ifConditionCall = {
          name,
          category: rule.category,
          color: rule.color,
          position: start,
          caller,
          controlType: 'if',
          isNegated
        };
      }
    }

    // if 블록
    const blockStart = code.indexOf('{', condEnd);
    if (blockStart === -1) return { calls, end: condEnd + 1 };
    
    const blockEnd = this.findBrace(code, blockStart);
    const ifBlock = code.substring(blockStart + 1, blockEnd);
    
    // if 블록 내부 파싱 (재귀)
    stack.push({ type: 'if', start });
    const ifCalls = this.parseWithStack(ifBlock, caller);
    stack.pop();

    // else 확인
    let elseStart = blockEnd + 1;
    while (elseStart < code.length && /\s/.test(code[elseStart])) elseStart++;
    
    const hasElse = code.substring(elseStart).startsWith('else');
    let elseCalls = [];
    let elseEnd = blockEnd + 1;

    if (hasElse) {
      const elseBlockStart = code.indexOf('{', elseStart);
      if (elseBlockStart !== -1) {
        const elseBlockEnd = this.findBrace(code, elseBlockStart);
        const elseBlock = code.substring(elseBlockStart + 1, elseBlockEnd);
        
        stack.push({ type: 'else', start: elseStart });
        elseCalls = this.parseWithStack(elseBlock, caller);
        stack.pop();
        
        elseEnd = elseBlockEnd + 1;
      }
    }

    // 조건 함수가 없지만 블록 내부에 함수 호출이 있으면 조건식 노드 생성
    if (!ifConditionCall && (ifCalls.length > 0 || elseCalls.length > 0)) {
      ifConditionCall = {
        name: condition,
        category: 'condition',
        color: '#f59e0b',
        position: start,
        caller,
        controlType: 'if',
        isNegated: false
      };
    }

    // if 조건 함수가 있으면 분기 노드 생성
    if (ifConditionCall) {
      ifConditionCall.branches = {
        ifBranch: ifCalls,
        elseBranch: elseCalls
      };
      ifConditionCall.hasCodeAfter = this.hasCodeAfter(code, elseEnd);
      ifConditionCall.isNegated = isNegated;
      calls.push(ifConditionCall);
    } else {
      // 조건 함수가 없으면 내부 함수들을 그대로 반환
      calls.push(...ifCalls);
      if (elseCalls.length > 0) {
        calls.push(...elseCalls);
      }
    }

    return { calls, end: elseEnd };
  }

  parseSwitch(code, start, stack, caller) {
    const calls = [];
    
    const condStart = code.indexOf('(', start);
    const condEnd = this.findParen(code, condStart);
    const blockStart = code.indexOf('{', condEnd);
    if (blockStart === -1) return { calls, end: condEnd + 1 };
    
    const blockEnd = this.findBrace(code, blockStart);
    const switchBlock = code.substring(blockStart + 1, blockEnd);
    
    // case별 파싱
    const cases = [];
    const casePattern = /case\s+["']([^"']+)["']\s*:|default\s*:/g;
    let match;
    const caseStarts = [];
    
    while ((match = casePattern.exec(switchBlock)) !== null) {
      caseStarts.push({
        name: match[1] || 'default',
        pos: match.index
      });
    }

    for (let i = 0; i < caseStarts.length; i++) {
      const caseStart = caseStarts[i];
      const nextPos = i + 1 < caseStarts.length ? caseStarts[i + 1].pos : switchBlock.length;
      let caseBlock = switchBlock.substring(caseStart.pos, nextPos);
      
      const breakPos = caseBlock.indexOf('break');
      if (breakPos !== -1) caseBlock = caseBlock.substring(0, breakPos);
      
      stack.push({ type: 'case', name: caseStart.name });
      const caseCalls = this.parseWithStack(caseBlock, caller);
      stack.pop();
      
      if (caseCalls.length > 0) {
        cases.push({ name: caseStart.name, calls: caseCalls });
      }
    }

    if (cases.length > 0) {
      calls.push({
        name: 'switch 분기',
        category: 'switch',
        color: '#8b5cf6',
        position: start,
        caller,
        controlType: 'switch',
        cases
      });
    }

    return { calls, end: blockEnd + 1 };
  }

  parseLoop(code, start, type, stack, caller) {
    const calls = [];
    
    const parenStart = code.indexOf('(', start);
    const parenEnd = this.findParen(code, parenStart);
    const blockStart = code.indexOf('{', parenEnd);
    if (blockStart === -1) return { calls, end: parenEnd + 1 };
    
    const blockEnd = this.findBrace(code, blockStart);
    const loopBlock = code.substring(blockStart + 1, blockEnd);
    
    stack.push({ type: 'loop', loopType: type });
    const loopCalls = this.parseWithStack(loopBlock, caller);
    stack.pop();

    if (loopCalls.length > 0) {
      calls.push({
        name: `${type} 반복`,
        category: 'loop',
        color: '#06b6d4',
        position: start,
        caller,
        controlType: type,
        loopCalls
      });
    }

    return { calls, end: blockEnd + 1 };
  }

  hasCodeAfter(code, pos) {
    let i = pos;
    while (i < code.length) {
      const char = code[i];
      if (/\s/.test(char)) {
        i++;
        continue;
      }
      if (code.substring(i, i + 2) === '//') {
        i = code.indexOf('\n', i);
        if (i === -1) return false;
        i++;
        continue;
      }
      if (code.substring(i, i + 2) === '/*') {
        i = code.indexOf('*/', i);
        if (i === -1) return false;
        i += 2;
        continue;
      }
      if (char === '}') return false;
      return true;
    }
    return false;
  }

  findParen(code, start) {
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

  findBrace(code, start) {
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
