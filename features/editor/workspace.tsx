'use client'

import { useSearchParams } from 'next/navigation'
import { Icon } from '@/components/icon'
import { Help } from '@/components/help'
import { labs, Lesson, steps, Walkthrough, type Lab } from './guide'
import { experiments, experimentInput, type Experiment } from './experiments'
import { useMemo, useState, type FormEvent } from 'react'
import { ReactFlowProvider, type XYPosition } from '@xyflow/react'
import type { Edge, Graph, Node, RunInput } from '@/domain/models'
import { starterInput } from '@/domain/starter'
import { MAX_GRAPH_NODES } from '@/domain/topology'
import { loadLocalDesign, saveLocalDesign } from '@/persistence/local-design'
import { initialLayout, nodeLabels, type Positions } from './canvas-model'
import { connectNodes, makeNode, removeEdge, removeNode, setIngress, validateDraftGraph } from './graph-edit'
import { InfrastructureCanvas, infrastructureDragType } from './infrastructure-canvas'
import { NodeInspector } from './node-inspector'
import { prepareRunInput } from './run-input'
import type { CanvasHealth } from './simulation-timeline'
import { FaultSchedule } from './fault-schedule'
import { PricingForm } from './pricing-form'
import { withGraph } from '@/cost/provisioned'
import { SimulationPanel } from './simulation-panel'
import { WorkloadForm } from './workload-form'
import { templateNames, useStarterTemplates, type TemplateId } from './starter-canvas'

const library = {
  loadBalancer: 'Distributes arrivals across eligible replicas.',
  api: 'Processes requests up to its configured service capacity.',
  cache: 'Serves hits locally and forwards misses downstream.',
  database: 'Shares read and write capacity across upstream services.',
} satisfies Record<Node['kind'], string>
const kinds = Object.keys(library) as Node['kind'][]

function ConnectionForm({ graph, source, connect }: {
  graph: Graph
  source: Node
  connect: (source: string, target: string, role?: Edge['role']) => void
}) {
  const targets = graph.nodes.filter(node => node.id !== source.id)
  if (!targets.length) return null
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const target = form.get('target')
    const role = form.get('role')
    if (typeof target !== 'string') return
    const cacheRole = role === 'cacheMiss' || role === 'cacheWrite' || role === 'cacheBypass' ? role : undefined
    connect(source.id, target, cacheRole)
  }
  return <form className="editor-fields" onSubmit={submit}>
    <label>Connect to<select name="target">
      {targets.map(node => <option key={node.id} value={node.id}>{nodeLabels[node.kind]} · {node.id}</option>)}
    </select></label>
    {source.kind === 'cache' && <label>Connection role<select name="role">
      <option value="cacheMiss">Cache miss</option>
      <option value="cacheWrite">Cache write</option>
      <option value="cacheBypass">Cache bypass</option>
    </select></label>}
    <button type="submit">Connect</button>
  </form>
}

function Editor({ initial, templates, lesson }: { initial: Graph; lesson?: Experiment; templates: NonNullable<ReturnType<typeof useStarterTemplates>> }) {
  const [draft, setDraft] = useState<RunInput>(() => lesson ? experimentInput(lesson) : starterInput(initial))
  const [lab, setLab] = useState<Lab>('design')
  const [expanded, setExpanded] = useState(false)
  const [step, setStep] = useState<number | null>(null)
  const [showLesson, setShowLesson] = useState(!!lesson)

  function chooseLab(next: Lab) {
    setLab(next)
    setExpanded(false)
  }

  function moveStep(index: number) {
    if (!steps[index]) {
      setStep(null)
      document.getElementById('tour')?.focus()
      return
    }
    setShowLesson(false)
    setStep(index)
    chooseLab(steps[index][0])
    requestAnimationFrame(() => {
      document.getElementById('walkthrough')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }
  const [positions, setPositions] = useState<Positions>(() => initialLayout(draft.graph))
  const [viewportKey, setViewportKey] = useState(0)
  const [kind, setKind] = useState<Node['kind']>('loadBalancer')
  const [selection, select] = useState<{ type: 'node' | 'edge'; id: string } | null>(null)
  const [editingItem, setEditingItem] = useState(false)
  const [templateId, setTemplateId] = useState<TemplateId>(lesson?.replicated ? 'replicated-api' : 'single-api')
  const [status, setStatus] = useState('')
  const [prepared, setPrepared] = useState<RunInput | null>(null)
  const [health, setHealth] = useState<CanvasHealth>()
  const [revision, setRevision] = useState(0)
  const [workloadKey, setWorkloadKey] = useState(0)
  const [editingRates, setEditingRates] = useState(false)
  const [editingTraffic, setEditingTraffic] = useState(false)
  const pending = [editingItem && 'inspector', editingTraffic && 'workload', editingRates && 'price'].filter(Boolean).join(' and ')
  const graph = draft.graph
  const node = selection?.type === 'node' ? graph.nodes.find(node => node.id === selection.id) : undefined
  const edge = selection?.type === 'edge' ? graph.edges.find(edge => edge.id === selection.id) : undefined
  const errors = useMemo(() => validateDraftGraph(graph), [graph])

  function setSelection(next: typeof selection) {
    if (next?.id !== selection?.id || next?.type !== selection?.type) setEditingItem(false)
    if (next) chooseLab('design')
    select(next)
  }

  function applyGraph(next: Graph) {
    setHealth(undefined)
    setRevision(value => value + 1)
    setDraft(current => withGraph(current, next))
    setPrepared(null)
  }

  function replaceDraft(input: RunInput, layout: Positions = initialLayout(input.graph)) {
    setShowLesson(false)
    chooseLab('design')
    setEditingRates(false)
    setEditingTraffic(false)
    setWorkloadKey(value => value + 1)
    setRevision(value => value + 1)
    setDraft(structuredClone(input))
    setPrepared(null)
    setSelection(null)
    setPositions(layout)
    setViewportKey(current => current + 1)
    setHealth(undefined)
  }

  function addNode(nodeKind: Node['kind'], position?: XYPosition) {
    if (graph.nodes.length >= MAX_GRAPH_NODES) return setStatus('The canvas supports up to ' + MAX_GRAPH_NODES + ' nodes.')
    const usedIds = new Set(graph.nodes.map(node => node.id))
    let suffix = 1
    while (usedIds.has(nodeKind + '-' + suffix)) suffix++
    const id = nodeKind + '-' + suffix
    const added = makeNode(nodeKind, id)
    applyGraph({ ...graph, nodes: [...graph.nodes, added], ingressNodeId: graph.nodes.length ? graph.ingressNodeId : id })
    setPositions(current => ({ ...current, [id]: position ?? { x: 185, y: (graph.nodes.length - 1) * 75 } }))
    setSelection({ type: 'node', id })
    setStatus('Added ' + nodeLabels[nodeKind] + '.')
  }

  function connect(source: string, target: string, role?: Edge['role']) {
    const result = connectNodes(graph, source, target, crypto.randomUUID(), role)
    if (!result.ok) return setStatus(result.message)
    applyGraph(result.graph)
    setStatus('Connected ' + source + ' to ' + target + '.')
  }

  function changeNode(next: Node) {
    setEditingItem(false)
    const edges = graph.edges.map(edge => next.kind === 'loadBalancer' && next.routing === 'weighted' &&
      edge.sourceId === next.id && edge.role === 'balance' && edge.weight === undefined
      ? { ...edge, weight: 1 } : edge)
    applyGraph({ ...graph, edges, nodes: graph.nodes.map(node => node.id === next.id ? next : node) })
    setStatus('Updated ' + next.id + '.')
  }

  function deleteNode(id: string) {
    setHealth(undefined)
    setRevision(value => value + 1)
    setDraft(current => ({
      ...withGraph(current, removeNode(current.graph, id)),
      failures: current.failures.filter(failure => failure.nodeId !== id),
    }))
    setPrepared(null)
    setPositions(current => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)))
    setSelection(null)
    setStatus('Removed ' + id + ' and its connections.')
  }

  function openStarter() {
    const next = templates.graphs[templateId]
    if (!next) return setStatus('This starter is unavailable.')
    replaceDraft(starterInput(next))
    setStatus('Opened ' + templateNames[templateId] + '.')
  }

  function save() {
    try {
      saveLocalDesign(window.localStorage, { input: prepareRunInput(graph, draft), positions })
      setStatus('Saved the current design in this browser.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The design could not be saved.')
    }
  }

  function reopen() {
    try {
      const saved = loadLocalDesign(window.localStorage)
      if (!saved) return setStatus('This browser has no saved design.')
      replaceDraft(saved.input, saved.positions)
      setStatus('Reopened the saved design.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'The saved design could not be reopened.')
    }
  }

  return <div className="architecture-editor">
    <nav className="workflow-links" aria-label="Studio tools">
      {(Object.keys(labs) as Lab[]).map(item => <button key={item} aria-pressed={lab === item}
        onClick={() => {
          chooseLab(item)
          if (window.matchMedia('(max-width: 760px)').matches) {
            requestAnimationFrame(() => document.getElementById(item)?.focus())
          }
        }}><Icon name={item}/>{labs[item]}{item === 'faults' && draft.failures.length > 0 &&
          <span aria-hidden="true">{draft.failures.length}</span>}</button>)}
      <a href="#results">Run &amp; results ↓</a>
    </nav>
    <div className="editor-toolbar" id="design" tabIndex={-1}>
      <label>Starter<select value={templateId} onChange={event => setTemplateId(event.target.value as TemplateId)}>
        {Object.entries(templateNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <button onClick={openStarter} disabled={!templates.graphs[templateId]}>Open starter</button>
      <button onClick={save} disabled={errors.length > 0 || !!pending}><Icon name="save" size={16} />Save design</button>
      <button onClick={reopen}>Reopen saved design</button>
      <span className="save-note">One local save per browser. Saving replaces it.</span>
      <button id="tour" onClick={() => moveStep(step === null ? 0 : -1)}>
        <Icon name="learn" />{step === null ? 'Start tour' : 'Close tour'}</button>
    </div>
    {step !== null && <Walkthrough index={step} move={moveStep} />}
    {lesson && showLesson && <Lesson lesson={lesson} close={() => setShowLesson(false)} />}
    <p className="editor-notice">{templates.notice}</p>
    <p className="editor-notice" role="status">{status}</p>
    <section className={'bench' + (expanded ? ' expanded' : '')} aria-label="Architecture canvas and tools">
      <aside className="palette"><h2>Components <Help topic="components" label="components" /></h2><div className="library">
        {kinds.map(item => <button key={item} draggable aria-pressed={!selection && kind === item}
          onClick={() => { setKind(item); setSelection(null) }}
          onDragStart={event => {
            event.dataTransfer.setData(infrastructureDragType, item)
            event.dataTransfer.effectAllowed = 'copy'
          }}
         data-kind={item}><Icon name={item} />{nodeLabels[item]}</button>)}
      </div><button className="editor-action" onClick={() => addNode(kind)}>Add {nodeLabels[kind]}</button>
      <p>Drag onto the grid or choose a type and press Add. Select a node to configure or connect it.</p>
      <a className="lesson-link" href="/learn#experiments" target="_blank"><Icon name="learn" />Six guided experiments ↗</a></aside>
      <div className="canvas" id="canvas" tabIndex={-1}>
        <div className="canvas-bar"><h2>Architecture</h2><span>{graph.nodes.length} nodes · {graph.edges.length} routes</span>
          {health && <a href="#playback">Playback ↓</a>}
          <button aria-pressed={expanded} onClick={() => setExpanded(!expanded)}><Icon name="expand" size={15} />{expanded ? 'Restore' : 'Expand'}</button>
        </div>
        <ReactFlowProvider key={viewportKey}>
          <InfrastructureCanvas graph={graph} positions={positions} selectedNodeId={node?.id ?? null} selectedEdgeId={edge?.id ?? null}
            health={health}
            onPosition={updates => setPositions(current => ({ ...current, ...updates }))}
            onSelectNode={id => setSelection(id ? { type: 'node', id } : null)}
            onSelectEdge={id => setSelection(id ? { type: 'edge', id } : null)}
            onAdd={addNode} onConnect={({ source, target }) => connect(source, target)} />
        </ReactFlowProvider>
        {graph.nodes.length === 0 && <p>Add a component to start a design.</p>}
      </div>
      <aside className="lab-panel">
        <section hidden={lab !== 'design'} id="inspector" tabIndex={-1}>
        <h2>Inspector <Help topic="components" label="configuration" /></h2>
        <label className="inspector-target">Inspect node or connection
          <select value={selection ? selection.type + ':' + selection.id : ''} onChange={event => {
            const value = event.target.value
            setSelection(value ? { type: value.startsWith('node:') ? 'node' : 'edge', id: value.slice(5) } : null)
          }}>
            <option value="">Choose an item</option>
            <optgroup label="Nodes">{graph.nodes.map(item =>
              <option key={item.id} value={'node:' + item.id}>{nodeLabels[item.kind]} · {item.id}</option>)}</optgroup>
            <optgroup label="Connections">{graph.edges.map(item =>
              <option key={item.id} value={'edge:' + item.id}>{item.sourceId} → {item.targetId} · {item.role}</option>)}</optgroup>
          </select>
        </label>
        {node ? <>
          <h3>{nodeLabels[node.kind]} · {node.id}</h3>
          <div onChange={() => setEditingItem(true)}>
            <NodeInspector node={node} onChange={changeNode} />
          </div>
          <ConnectionForm key={node.id} graph={graph} source={node} connect={connect} />
          <button className="editor-action" disabled={graph.ingressNodeId === node.id} onClick={() => {
            const result = setIngress(graph, node.id)
            if (!result.ok) return setStatus(result.message)
            applyGraph(result.graph)
            setStatus('Set ' + node.id + ' as ingress.')
          }}>Set as ingress</button>
          <button className="editor-action" onClick={() => deleteNode(node.id)}>Remove node</button>
        </> : edge ? <>
          <h3>{edge.sourceId} → {edge.targetId}</h3>
          <p>Routing role: {edge.role}</p>
          {edge.role === 'balance' && <form key={edge.id} onChange={() => setEditingItem(true)} onSubmit={event => {
            event.preventDefault()
            const weight = Number(new FormData(event.currentTarget).get('weight'))
            if (!Number.isFinite(weight) || weight <= 0) return setStatus('Enter a positive route weight.')
            setEditingItem(false)
            applyGraph({ ...graph, edges: graph.edges.map(item => item.id === edge.id ? { ...edge, weight } : item) })
            setStatus('Updated the route weight.')
          }}>
            <label>Route weight<input type="number" name="weight" required step="any" defaultValue={edge.weight ?? 1} /></label>
            <p>Used when the load balancer uses weighted routing.</p>
            <button type="submit">Apply weight</button>
          </form>}
          <button className="editor-action" onClick={() => {
            applyGraph(removeEdge(graph, edge.id))
            setSelection(null)
            setStatus('Removed the connection.')
          }}>Remove connection</button>
        </> : <div className="empty-inspector"><Icon name="design" size={26}/><h3>Explore a component</h3>
          <p>Select a node or connection on the grid or use the list above.</p>
          <p><strong>{nodeLabels[kind]}</strong> · {library[kind]}</p>
          <button onClick={() => chooseLab('traffic')}>Configure traffic <Icon name="arrow" size={15}/></button></div>}
        {editingItem && <p>Apply edits before selecting another item to keep your changes.</p>}
        </section>
      <section id="traffic" tabIndex={-1} hidden={lab !== 'traffic'}><h2>Traffic workload <Help topic="engine" label="traffic and queues" /></h2>
        <WorkloadForm key={workloadKey} input={draft} onEdit={() => setEditingTraffic(true)} onApply={profile => {
          setEditingTraffic(false)
          setDraft(current => ({ ...current, traffic: { ...current.traffic, profile } }))
          setRevision(value => value + 1)
          setPrepared(null)
        }} />
        <button className="editor-action" disabled={errors.length > 0 || !!pending} onClick={() => {
          try {
            setPrepared(prepareRunInput(graph, draft))
            setStatus('Validated the current simulation input.')
          } catch (error) {
            setPrepared(null)
            setStatus(error instanceof Error ? error.message : 'The simulation input is invalid.')
          }
        }}>Validate simulation input</button>
        {prepared && <p>Seed {prepared.seed} · {prepared.durationMs / 1000} seconds · {prepared.graph.nodes.length} nodes</p>}
      </section>
      <div hidden={lab !== 'faults'}><FaultSchedule key={'faults-' + workloadKey} input={draft} onChange={failures => {
        setDraft(current => ({ ...current, failures }))
        setRevision(value => value + 1)
        setPrepared(null)
      }} /></div>
        <section id="pricing" tabIndex={-1} hidden={lab !== 'pricing'}>
          <h2>Cost lab <Help topic="cost" label="prices and replicas" /></h2>
          <p>Apply your rates and run the model. Eligible designs can compare a replica below the timeline.</p>
          <a href="#results">View results ↓</a>
        <PricingForm key={workloadKey} input={draft} onEdit={() => setEditingRates(true)} onApply={pricing => {
          setEditingRates(false)
          setDraft(current => ({ ...current, pricing }))
          setRevision(value => value + 1)
          setPrepared(null)
        }} />
      </section>

      </aside>
    </section>
    <div id="validation" tabIndex={-1}>
      {errors.length > 0 && <ul className="validation-errors" role="alert">{errors.map((error, index) =>
        <li key={index}>{error}</li>)}</ul>}
    </div>
    <div className="panels">
      <SimulationPanel key={'run-' + revision} input={draft} invalid={errors.length > 0} pending={pending} onHealth={setHealth}
        onApply={next => {
          replaceDraft(next)
          setStatus('Applied API replica. Run the updated design or save it in this browser.')
        }} />
    </div>
  </div>
}

export function Workspace() {
  const params = useSearchParams()
  const lesson = experiments.find(item => item.id === params.get('experiment'))
  const templates = useStarterTemplates()
  if (!templates) return <p role="status">Loading starters…</p>
  const initial = templates.graphs[lesson?.replicated ? 'replicated-api' : 'single-api']
  return initial ? <Editor key={lesson?.id} lesson={lesson} initial={initial} templates={templates} /> : <p role="alert">The initial architecture could not be loaded.</p>
}
