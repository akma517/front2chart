/**
 * MermaidGenerator - Mermaid 다이어그램 코드 생성
 */
class MermaidGenerator {
  constructor(config) {
    this.config = config.diagramGeneration;
  }

  /**
   * Mermaid 코드 생성
   */
  generate(flow) {
    const lines = [];

    // 헤더
    lines.push(`flowchart ${this.config.direction}`);
    lines.push('');

    // 고아 노드를 서브그래프로 최상단에 추가
    if (flow.orphanNodes && flow.orphanNodes.length > 0) {
      lines.push('    subgraph 함수목록');
      lines.push('        direction LR');
      
      for (let i = 0; i < flow.orphanNodes.length; i++) {
        const node = flow.orphanNodes[i];
        const nodeId = this.sanitizeId(node.id);
        const label = this.escapeLabel(node.label);
        lines.push(`        ${nodeId}[${label}]`);
        
        // 가로 방향 연결 (보이지 않는 연결선)
        if (i < flow.orphanNodes.length - 1) {
          const nextNodeId = this.sanitizeId(flow.orphanNodes[i + 1].id);
          lines.push(`        ${nodeId} ~~~ ${nextNodeId}`);
        }
      }
      
      lines.push('    end');
      lines.push('');
      lines.push('    style 함수목록 fill:#f9f9f9,stroke:#ddd,stroke-width:2px');
      lines.push('');
    }

    // 모든 노드 정의
    for (const node of flow.nodes) {
      const nodeId = this.sanitizeId(node.id);
      const shape = this.getNodeShape(node);
      const label = this.escapeLabel(node.label);
      const shapeDef = shape.replace('{label}', label);
      lines.push(`    ${nodeId}${shapeDef}`);
    }

    lines.push('');

    // 엣지 정의
    for (const edge of flow.edges) {
      const fromId = this.sanitizeId(edge.from);
      const toId = this.sanitizeId(edge.to);

      const label = edge.label || this.config.edgeLabels[edge.type] || '';
      const edgeDef = label ? `-->|${label}|` : '-->';
      
      lines.push(`    ${fromId} ${edgeDef} ${toId}`);
    }

    // 함수목록과 메인 플로우 연결 (보이지 않는 연결선으로 위치 고정)
    if (flow.orphanNodes && flow.orphanNodes.length > 0 && flow.edges.length > 0) {
      lines.push('');
      
      // 최상위 노드 찾기 (들어오는 엣지가 없는 노드)
      const incomingNodes = new Set(flow.edges.map(e => e.to));
      const topNodes = flow.nodes.filter(node => !incomingNodes.has(node.id));
      
      // 함수목록과 모든 최상위 노드 연결
      for (const topNode of topNodes) {
        const topNodeId = this.sanitizeId(topNode.id);
        lines.push(`    함수목록 ~~~ ${topNodeId}`);
      }
    }

    return lines.join('\n');
  }

  /**
   * 컴포넌트별로 노드 그룹화
   */
  groupByComponent(flow) {
    const groups = new Map();
    
    // 컴포넌트 노드 찾기
    const componentNodes = flow.nodes.filter(n => 
      ['button', 'grid', 'combo'].includes(n.type)
    );
    
    for (const component of componentNodes) {
      // 해당 컴포넌트에서 시작하는 흐름 추적
      const relatedNodes = this.findRelatedNodes(flow, component.id);
      
      if (relatedNodes.length > 0) {
        groups.set(component.id, {
          componentLabel: component.label,
          nodes: relatedNodes
        });
      }
    }
    
    return groups;
  }

  /**
   * 컴포넌트와 관련된 모든 노드 찾기
   */
  findRelatedNodes(flow, componentId) {
    const related = [];
    const visited = new Set();
    
    const traverse = (nodeId) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      
      const node = flow.nodes.find(n => n.id === nodeId);
      if (node) {
        related.push(node);
      }
      
      // 다음 노드 찾기
      const outgoingEdges = flow.edges.filter(e => e.from === nodeId);
      for (const edge of outgoingEdges) {
        traverse(edge.to);
      }
    };
    
    traverse(componentId);
    return related;
  }

  /**
   * 노드 모양 가져오기
   */
  getNodeShape(node) {
    return this.config.nodeShapes[node.type] || '[{label}]';
  }

  /**
   * ID 정리 (Mermaid 호환)
   */
  sanitizeId(id) {
    return id
      .replace(/[^a-zA-Z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }

  /**
   * 라벨 이스케이프
   */
  escapeLabel(label) {
    return label
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\(/g, '')
      .replace(/\)/g, '');
  }

  /**
   * 메타데이터 추가
   */
  generateWithMetadata(flow, xmlModel) {
    const mermaidCode = this.generate(flow);
    
    const metadata = [
      `%% Front2Chart Generated Diagram`,
      `%% Screen: ${xmlModel.screenId}`,
      `%% File: ${xmlModel.fileName}`,
      `%% Generated: ${new Date().toISOString()}`,
      `%% Components: ${xmlModel.components.length}`,
      `%% Events: ${xmlModel.events.length}`,
      ''
    ].join('\n');

    return metadata + mermaidCode;
  }
}
