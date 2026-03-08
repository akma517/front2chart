/**
 * FlowBuilder - 스택 기반 플로우 생성
 */
class FlowBuilder {
  constructor(config) {
    this.config = config;
  }

  build(xmlModel, jsAnalysis) {
    const flow = {
      screenId: xmlModel.screenId,
      nodes: [],
      edges: []
    };

    const componentsWithEvents = new Set(xmlModel.events.map(e => e.componentId));
    
    for (const component of xmlModel.components) {
      if (componentsWithEvents.has(component.id)) {
        const displayLabel = component.label !== component.id 
          ? `${component.label} (${component.id})`
          : component.label;
          
        flow.nodes.push({
          id: component.id,
          type: component.type,
          label: displayLabel,
          icon: component.icon,
          color: component.color
        });
      }
    }

    for (const event of xmlModel.events) {
      const eventNodeId = `evt_${event.id}`;
      const handlerNodeId = `fn_${event.handler}`;

      flow.nodes.push({
        id: eventNodeId,
        type: 'event',
        label: `${event.type}`
      });

      flow.nodes.push({
        id: handlerNodeId,
        type: 'handler',
        label: `${event.handler}()`
      });

      flow.edges.push({
        from: event.componentId,
        to: eventNodeId,
        type: 'ui-event'
      });

      flow.edges.push({
        from: eventNodeId,
        to: handlerNodeId,
        type: 'handler-call',
        label: '호출'
      });

      const handlerCalls = jsAnalysis.calls.filter(c => c.caller === event.handler);
      this.buildFlow(handlerCalls, handlerNodeId, flow);
    }

    for (const component of xmlModel.components) {
      if (component.navigation) {
        const navNodeId = `nav_${component.navigation}`;
        flow.nodes.push({
          id: navNodeId,
          type: 'navigation',
          label: component.navigation
        });
        flow.edges.push({
          from: component.id,
          to: navNodeId,
          type: 'navigation',
          label: '이동'
        });
      }
    }

    const connectedNodes = new Set();
    for (const edge of flow.edges) {
      connectedNodes.add(edge.from);
      connectedNodes.add(edge.to);
    }
    
    const orphanNodes = flow.nodes.filter(node => !connectedNodes.has(node.id));
    const controlTypes = ['loop', 'switch', 'condition'];
    flow.orphanNodes = orphanNodes.filter(node => !controlTypes.includes(node.type));

    // 최하단 종료 노드 제거
    this.removeLeafEndNodes(flow);

    return flow;
  }

  buildFlow(calls, prevId, flow) {
    for (let idx = 0; idx < calls.length; idx++) {
      const call = calls[idx];
      const nodeId = `${call.name}_${call.position}`.replace(/[^a-zA-Z0-9]/g, '_');

      // if 분기
      if (call.controlType === 'if' && call.branches) {
        if (!flow.nodes.find(n => n.id === nodeId)) {
          flow.nodes.push({
            id: nodeId,
            type: 'condition',
            label: call.name,
            color: call.color
          });
        }
        
        if (prevId) {
          flow.edges.push({ from: prevId, to: nodeId, type: 'function-call' });
        }

        // 다음 함수 찾기
        const nextCall = idx + 1 < calls.length ? calls[idx + 1] : null;
        const nextNodeId = nextCall ? `${nextCall.name}_${nextCall.position}`.replace(/[^a-zA-Z0-9]/g, '_') : null;

        // 부정 연산자가 있으면 분기 반전
        let yesBranch = call.branches.ifBranch;
        let noBranch = call.branches.elseBranch;
        let yesLabel = 'Yes';
        let noLabel = 'No';
        if (call.isNegated) {
          yesBranch = call.branches.elseBranch;
          noBranch = call.branches.ifBranch;
          yesLabel = 'No';  // 부정이면 레이블도 반전
          noLabel = 'Yes';
        }

        // Yes 분기
        if (yesBranch && yesBranch.length > 0) {
          const edgeCountBefore = flow.edges.length;
          this.buildFlow(yesBranch, nodeId, flow);
          
          if (flow.edges.length > edgeCountBefore) {
            flow.edges[edgeCountBefore].type = 'condition-yes';
            flow.edges[edgeCountBefore].label = yesLabel;
          }
          
          // Yes 분기 끝에서 다음 함수로 연결
          if (nextNodeId && call.hasCodeAfter) {
            const lastYesNode = this.getLastNode(flow, yesBranch);
            if (lastYesNode && !flow.edges.find(e => e.from === lastYesNode && e.to === nextNodeId)) {
              flow.edges.push({ from: lastYesNode, to: nextNodeId, type: 'function-call' });
            }
          } else if (!call.hasCodeAfter) {
            // Yes 분기 끝에 종료 노드
            const lastYesNode = this.getLastNode(flow, yesBranch);
            if (lastYesNode) {
              const endNodeId = `end_yes_${nodeId}`;
              if (!flow.nodes.find(n => n.id === endNodeId)) {
                flow.nodes.push({ id: endNodeId, type: 'end', label: '종료' });
              }
              flow.edges.push({ from: lastYesNode, to: endNodeId, type: 'function-call' });
            }
          }
        } else if (call.hasCodeAfter && nextNodeId) {
          // Yes 분기가 비어있고 뒤에 코드가 있으면
          if (call.isNegated) {
            // 부정이면 Yes는 다음 코드로
            flow.edges.push({ from: nodeId, to: nextNodeId, type: 'condition-yes', label: yesLabel });
          } else {
            // 일반적으로는 Yes는 종료
            const endNodeId = `end_yes_${nodeId}`;
            if (!flow.nodes.find(n => n.id === endNodeId)) {
              flow.nodes.push({ id: endNodeId, type: 'end', label: '종료' });
            }
            flow.edges.push({ from: nodeId, to: endNodeId, type: 'condition-yes', label: yesLabel });
          }
        } else if (!call.hasCodeAfter) {
          // Yes 분기가 비어있고 뒤에 코드가 없으면 종료 노드
          const endNodeId = `end_yes_${nodeId}`;
          if (!flow.nodes.find(n => n.id === endNodeId)) {
            flow.nodes.push({ id: endNodeId, type: 'end', label: '종료' });
          }
          flow.edges.push({ from: nodeId, to: endNodeId, type: 'condition-yes', label: yesLabel });
        }

        // No 분기
        if (noBranch && noBranch.length > 0) {
          const edgeCountBefore = flow.edges.length;
          this.buildFlow(noBranch, nodeId, flow);
          
          if (flow.edges.length > edgeCountBefore) {
            flow.edges[edgeCountBefore].type = 'condition-no';
            flow.edges[edgeCountBefore].label = noLabel;
          }
          
          // No 분기 끝에서 다음 함수로 연결
          if (nextNodeId && call.hasCodeAfter) {
            const lastNoNode = this.getLastNode(flow, noBranch);
            if (lastNoNode && !flow.edges.find(e => e.from === lastNoNode && e.to === nextNodeId)) {
              flow.edges.push({ from: lastNoNode, to: nextNodeId, type: 'function-call' });
            }
          } else if (!call.hasCodeAfter) {
            // No 분기 끝에 종료 노드
            const lastNoNode = this.getLastNode(flow, noBranch);
            if (lastNoNode) {
              const endNodeId = `end_no_${nodeId}`;
              if (!flow.nodes.find(n => n.id === endNodeId)) {
                flow.nodes.push({ id: endNodeId, type: 'end', label: '종료' });
              }
              flow.edges.push({ from: lastNoNode, to: endNodeId, type: 'function-call' });
            }
          }
        } else if (nextNodeId && call.hasCodeAfter) {
          // No 분기가 없으면
          if (call.isNegated) {
            // 부정이면 No는 종료
            const endNodeId = `end_no_${nodeId}`;
            if (!flow.nodes.find(n => n.id === endNodeId)) {
              flow.nodes.push({ id: endNodeId, type: 'end', label: '종료' });
            }
            flow.edges.push({ from: nodeId, to: endNodeId, type: 'condition-no', label: noLabel });
          } else {
            // 일반적으로는 No는 다음 코드로
            flow.edges.push({ from: nodeId, to: nextNodeId, type: 'condition-no', label: noLabel });
          }
        } else if (!call.hasCodeAfter) {
          // No 분기가 없고 뒤에 코드가 없으면 종료 노드
          const endNodeId = `end_no_${nodeId}`;
          if (!flow.nodes.find(n => n.id === endNodeId)) {
            flow.nodes.push({ id: endNodeId, type: 'end', label: '종료' });
          }
          flow.edges.push({ from: nodeId, to: endNodeId, type: 'condition-no', label: noLabel });
        }
        
        prevId = null;
      }
      // switch 분기
      else if (call.controlType === 'switch' && call.cases) {
        if (!flow.nodes.find(n => n.id === nodeId)) {
          flow.nodes.push({
            id: nodeId,
            type: 'switch',
            label: call.name,
            color: call.color
          });
        }
        
        if (prevId) {
          flow.edges.push({ from: prevId, to: nodeId, type: 'function-call' });
        }

        for (const caseInfo of call.cases) {
          if (caseInfo.calls.length === 0) continue;
          
          const edgeCountBefore = flow.edges.length;
          this.buildFlow(caseInfo.calls, nodeId, flow);
          
          if (flow.edges.length > edgeCountBefore) {
            flow.edges[edgeCountBefore].type = 'switch-case';
            flow.edges[edgeCountBefore].label = caseInfo.name;
          }
        }
        
        prevId = null;
      }
      // 일반 함수
      else if (!call.controlType) {
        if (!flow.nodes.find(n => n.id === nodeId)) {
          flow.nodes.push({
            id: nodeId,
            type: call.category,
            label: call.name,
            color: call.color
          });
        }
        
        if (prevId) {
          flow.edges.push({ from: prevId, to: nodeId, type: 'function-call' });
        }
        
        prevId = nodeId;
      }
    }
  }

  removeLeafEndNodes(flow) {
    const outgoingEdges = new Map();
    const incomingEdges = new Map();
    
    for (const edge of flow.edges) {
      if (!outgoingEdges.has(edge.from)) {
        outgoingEdges.set(edge.from, []);
      }
      outgoingEdges.get(edge.from).push(edge);
      
      if (!incomingEdges.has(edge.to)) {
        incomingEdges.set(edge.to, []);
      }
      incomingEdges.get(edge.to).push(edge);
    }

    // 루트 노드 찾기
    const rootNodes = flow.nodes.filter(node => !incomingEdges.has(node.id));
    const endNodesToRemove = [];

    // 각 루트마다 독립적으로 처리
    for (const root of rootNodes) {
      const subgraphNodes = new Set();
      const depths = new Map();
      
      // BFS로 서브그래프 노드와 깊이 계산
      const queue = [{ id: root.id, depth: 0 }];
      depths.set(root.id, 0);
      subgraphNodes.add(root.id);

      while (queue.length > 0) {
        const { id, depth } = queue.shift();
        const edges = outgoingEdges.get(id) || [];
        
        for (const edge of edges) {
          subgraphNodes.add(edge.to);
          const nextDepth = depth + 1;
          if (!depths.has(edge.to) || depths.get(edge.to) < nextDepth) {
            depths.set(edge.to, nextDepth);
            queue.push({ id: edge.to, depth: nextDepth });
          }
        }
      }

      // 이 서브그래프의 최대 깊이
      let maxDepth = 0;
      for (const [nodeId, depth] of depths.entries()) {
        if (subgraphNodes.has(nodeId) && depth > maxDepth) {
          maxDepth = depth;
        }
      }

      // 이 서브그래프의 최하단 종료 노드 찾기
      for (const node of flow.nodes) {
        if (
          node.type === 'end' &&
          subgraphNodes.has(node.id) &&
          !outgoingEdges.has(node.id) &&
          depths.get(node.id) === maxDepth
        ) {
          endNodesToRemove.push(node.id);
        }
      }
    }

    flow.nodes = flow.nodes.filter(node => !endNodesToRemove.includes(node.id));
    flow.edges = flow.edges.filter(edge => !endNodesToRemove.includes(edge.to));
  }

  getLastNode(flow, calls) {
    if (calls.length === 0) return null;
    const lastCall = calls[calls.length - 1];
    
    // 마지막이 if문이면 그 내부의 마지막 노드
    if (lastCall.controlType === 'if' && lastCall.branches) {
      if (lastCall.branches.ifBranch && lastCall.branches.ifBranch.length > 0) {
        return this.getLastNode(flow, lastCall.branches.ifBranch);
      }
    }
    
    return `${lastCall.name}_${lastCall.position}`.replace(/[^a-zA-Z0-9]/g, '_');
  }
}
