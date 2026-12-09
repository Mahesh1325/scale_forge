const nodes = [
  { x: 18, y: 92, label: 'Ingress', icon: '⇄' },
  { x: 150, y: 44, label: 'API A', icon: 'λ' },
  { x: 150, y: 140, label: 'API B', icon: 'λ' },
  { x: 282, y: 92, label: 'Database', icon: '▤' },
]

export function Topology() {
  return <figure className="blueprint">
    <figcaption><span className="lamp" />Illustrative architecture</figcaption>
    <svg viewBox="0 0 380 235" role="img" aria-label="Ingress distributes traffic across two API replicas that share a database">
      <g fill="none" stroke="#598985" strokeWidth="2">
        <path d="M98 114 H123 V66 H150 M123 114 V162 H150 M230 66 H255 V114 H282 M230 162 H255 V114"/>
      </g>
      {[123,255].map(x => <circle key={x} cx={x} cy="114" r="4" fill="#8ae9cd"/>)}
      <path d="M140 62l6 4-6 4 M140 158l6 4-6 4 M272 110l6 4-6 4" fill="none" stroke="#8ae9cd" strokeWidth="2"/>
      {nodes.map(n => <g key={n.label} transform={`translate(${n.x},${n.y})`}>
        <rect width="80" height="44" rx="6" fill="#162628" stroke="#547576"/>
        <text x="40" y="28" textAnchor="middle" fill="#9ff7da" fontSize="24">{n.icon}</text>
        <text x="40" y="60" textAnchor="middle" fill="#d0dcd9" fontSize="12">{n.label}</text>
      </g>)}
    </svg>
    <div className="drawing-foot"><span>Storefront topology</span><span>2 API replicas</span></div>
  </figure>
}
