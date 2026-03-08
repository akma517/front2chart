/**
 * XMLParser - WebSquare XML 파싱
 */
class XMLParser {
  constructor(ruleEngine, config) {
    this.ruleEngine = ruleEngine;
    this.config = config.xmlParsing;
  }

  /**
   * XML 문자열 파싱
   */
  parse(xmlString, fileName) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'text/xml');

    const model = {
      screenId: this.extractScreenId(fileName),
      fileName: fileName,
      components: [],
      events: [],
      scripts: [],
      dataBindings: []
    };

    // 컴포넌트 추출
    this.extractComponents(doc, model);

    // 스크립트 추출
    this.extractScripts(doc, model);

    return model;
  }

  /**
   * 화면 ID 추출
   */
  extractScreenId(fileName) {
    return fileName.replace(/\.(xml|XML)$/, '');
  }

  /**
   * 컴포넌트 추출
   */
  extractComponents(doc, model) {
    const body = doc.querySelector('body');
    if (!body) return;

    const allElements = body.querySelectorAll('*');

    for (const element of allElements) {
      const tagName = element.tagName;
      
      // 네임스페이스 필터링
      const hasNamespace = this.config.namespaces.some(ns => 
        tagName.startsWith(`${ns}:`)
      );
      
      if (!hasNamespace) continue;

      // 룰 매칭
      const rule = this.ruleEngine.matchComponent(tagName);
      if (!rule) continue;

      // 컴포넌트 정보 추출
      const component = {
        id: element.getAttribute('id') || `${rule.type}_${model.components.length}`,
        type: rule.type,
        tagName: tagName,
        label: this.ruleEngine.extractLabel(element, rule.labelFrom),
        icon: rule.icon,
        color: rule.color
      };

      // 데이터 바인딩
      if (rule.dataBindingAttr) {
        const binding = element.getAttribute(rule.dataBindingAttr);
        if (binding) {
          component.dataBinding = binding;
          model.dataBindings.push({
            componentId: component.id,
            dataCollection: binding
          });
        }
      }

      // 화면 전환
      if (rule.navigationAttr) {
        const nav = element.getAttribute(rule.navigationAttr);
        if (nav) {
          component.navigation = nav;
        }
      }

      model.components.push(component);

      // 이벤트 추출
      const events = this.ruleEngine.extractEvents(element, rule);
      for (const event of events) {
        model.events.push({
          id: `${component.id}.${event.type}`,
          componentId: component.id,
          type: event.type,
          handler: event.handler,
          source: event.source
        });
      }
    }
  }

  /**
   * 스크립트 추출 (CDATA 포함)
   */
  extractScripts(doc, model) {
    const scripts = doc.querySelectorAll('script');

    for (const script of scripts) {
      const type = script.getAttribute('type');
      
      if (!this.config.scriptType.includes(type)) continue;

      let content = script.textContent || '';

      // CDATA 제거
      if (this.config.cdataExtraction) {
        content = content.replace(/<!\[CDATA\[|\]\]>/g, '');
      }

      if (content.trim()) {
        model.scripts.push({
          type: type,
          content: content.trim()
        });
      }
    }
  }
}
