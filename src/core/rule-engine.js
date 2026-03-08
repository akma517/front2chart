/**
 * RuleEngine - 룰 기반 동적 파싱 엔진
 */
class RuleEngine {
  constructor(config) {
    this.config = config;
    this.componentRules = config.componentRules || [];
    this.eventRules = config.eventRules || [];
    this.functionCallRules = config.functionCallRules || [];
    this.debug = config.debug?.enabled || false;
  }

  /**
   * 컴포넌트 태그명으로 룰 매칭
   */
  matchComponent(tagName) {
    for (const rule of this.componentRules) {
      const pattern = new RegExp(rule.tagPattern);
      if (pattern.test(tagName)) {
        if (this.debug) {
          console.log(`[Rule Match] ${tagName} -> ${rule.type} (${rule.name})`);
        }
        return rule;
      }
    }
    return null;
  }

  /**
   * 이벤트 추출 (3가지 전략)
   */
  extractEvents(element, componentRule) {
    const events = [];

    for (const eventRule of this.eventRules) {
      if (!eventRule.enabled) continue;

      switch (eventRule.strategy) {
        case 'attribute':
          events.push(...this.extractAttributeEvents(element, eventRule, componentRule));
          break;
        case 'compound':
          events.push(...this.extractCompoundEvents(element, eventRule));
          break;
        case 'childNode':
          events.push(...this.extractChildNodeEvents(element, eventRule));
          break;
      }
    }

    return events;
  }

  /**
   * 속성 기반 이벤트 추출 (onclick="fnSearch")
   */
  extractAttributeEvents(element, eventRule, componentRule) {
    const events = [];
    const pattern = new RegExp(eventRule.attributePattern);
    const attributes = componentRule.eventAttributes || [];

    for (const attr of attributes) {
      if (pattern.test(attr) && element.hasAttribute(attr)) {
        const handler = element.getAttribute(attr);
        if (handler) {
          events.push({
            type: attr,
            handler: handler.trim(),
            source: 'attribute'
          });
        }
      }
    }

    return events;
  }

  /**
   * 복합 이벤트 문자열 추출 (event="onclick:fnSearch;onchange:fnChange")
   */
  extractCompoundEvents(element, eventRule) {
    const events = [];
    const attrValue = element.getAttribute(eventRule.attributeName);
    
    if (!attrValue) return events;

    const items = attrValue.split(eventRule.delimiter);
    const pattern = new RegExp(eventRule.itemPattern);

    for (const item of items) {
      const match = item.trim().match(pattern);
      if (match) {
        events.push({
          type: match[1],
          handler: match[2].trim(),
          source: 'compound'
        });
      }
    }

    return events;
  }

  /**
   * 자식 노드 이벤트 추출 (<events><cellClick handler="fn"/></events>)
   */
  extractChildNodeEvents(element, eventRule) {
    const events = [];
    const eventsNode = element.querySelector(eventRule.parentTag);
    
    if (!eventsNode) return events;

    for (const child of eventsNode.children) {
      const handler = child.getAttribute(eventRule.handlerAttribute);
      if (handler) {
        events.push({
          type: child.tagName.toLowerCase(),
          handler: handler.trim(),
          source: 'childNode'
        });
      }
    }

    return events;
  }

  /**
   * 함수 호출명으로 룰 매칭
   */
  matchFunctionCall(callName) {
    for (const rule of this.functionCallRules) {
      for (const pattern of rule.patterns) {
        const regex = new RegExp(pattern);
        if (regex.test(callName)) {
          if (this.debug) {
            console.log(`[Function Match] ${callName} -> ${rule.category}`);
          }
          return rule;
        }
      }
    }
    return null;
  }

  /**
   * 라벨 추출 (우선순위에 따라)
   */
  extractLabel(element, labelFrom) {
    for (const attr of labelFrom) {
      const value = element.getAttribute(attr);
      if (value) return value;
    }
    return element.getAttribute('id') || 'Unknown';
  }
}
