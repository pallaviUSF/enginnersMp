import { useState, useRef } from 'react'
import { Play, Pause, Maximize2, ShieldCheck, Box, Layers, Cpu, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EngineeringSimulations() {
  const [activeVideo, setActiveVideo] = useState(null)
  const [playingId, setPlayingId] = useState(null)

  const videos = [
    {
      id: 'galley-4ft',
      title: '4 ft Leaching Galley Mold Simulation',
      discipline: 'Mechanical & Heavy Mold Tooling',
      src: '/4 ft Leaching galley mold.mp4',
      badge: '3D Mold CAD / Tooling',
      specs: 'AISC · ASTM Precast · CNC Mold Assembly',
      desc: 'Kinematic mechanical actuation and structural mold release animation for high-strength precast concrete leaching chambers.',
      deliverables: ['STEP / SolidWorks 3D Mold', 'Draft angle validation', 'Parting line FEA']
    },
    {
      id: 'structural-view',
      title: 'Leaching Galley Structural View & Mold PX',
      discipline: 'Structural & Concrete Mechanics',
      src: '/Leaching Galley Structual view mold animation PX.mp4',
      badge: 'FEA & Exploded Assembly',
      specs: 'Eurocode 2 / ACI 318 · Hydrostatic Load',
      desc: 'Exploded structural assembly displaying reinforcement cage tolerance, lateral soil pressure retention ribs and lifting points.',
      deliverables: ['Reinforcement spacing check', 'Load dispersal analysis', 'Fabrication drawing set']
    },
    {
      id: 'leaching-galley',
      title: 'Leaching Galley 4 ft System Deployment',
      discipline: 'Civil & Environmental Hydraulics',
      src: '/Leaching galley 4 ft.mp4',
      badge: 'In-Situ Performance',
      specs: 'AASHTO H-20 Traffic Rated · Perforation Dynamics',
      desc: 'Full subsurface leaching gallery installation rendering illustrating storm water infiltration velocity and sediment dissipation.',
      deliverables: ['Hydraulic flow rating', 'AASHTO wheel load check', 'Civil trench specification']
    }
  ]

  const videoRefs = useRef({})

  const togglePlay = (id) => {
    const vid = videoRefs.current[id]
    if (!vid) return

    if (vid.paused) {
      // Pause others
      Object.keys(videoRefs.current).forEach(k => {
        if (k !== id && videoRefs.current[k]) {
          videoRefs.current[k].pause()
        }
      })
      vid.play()
      setPlayingId(id)
    } else {
      vid.pause()
      setPlayingId(null)
    }
  }

  return (
    <section className="emp-section" style={{ background: '#ffffff', borderTop: '1px solid #0b3161', borderBottom: '1px solid #0b3161', padding: '4.5rem 0' }}>
      <div className="container-wide">
        {/* Section Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '2rem', marginBottom: '3rem' }}>
          <div>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--navy)', display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.6rem' }}>
              <Box size={18} color="var(--red)" />
              <span>Verified Engineering Deliverables</span>
            </span>
            <h2 style={{ fontSize: 'clamp(2rem, 1.8rem + 1.5vw, 2.8rem)', fontWeight: 800, color: 'var(--navy)', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.2 }}>
              CAD, FEA &amp; Mold Tooling <span style={{ color: 'var(--red)' }}>Simulations</span>
            </h2>
            <p style={{ fontSize: '1.05rem', color: 'var(--navy)', opacity: 0.85, marginTop: '0.75rem', maxWidth: '740px', lineHeight: 1.65 }}>
              Browse verified mechanical tool assemblies, structural kinematics, and precast civil engineering simulations executed by chartered engineering specialists.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
            <Link to="/post-project" className="emp-btn emp-btn-primary emp-btn-md">
              <span>Commission a 3D Simulation</span>
              <ArrowRight size={15} />
            </Link>
            <Link to="/projects" className="emp-btn emp-btn-secondary emp-btn-md">
              <span>View Open Briefs</span>
            </Link>
          </div>
        </div>

        {/* 3 Interactive Animated Video Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
          {videos.map((vid) => {
            const isPlaying = playingId === vid.id

            return (
              <div
                key={vid.id}
                className="emp-card"
                style={{
                  background: '#ffffff',
                  border: '1px solid #0b3161',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 14px #0b3161',
                  transition: 'transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 28px #0b3161'
                  e.currentTarget.style.borderColor = 'var(--red)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 14px #0b3161'
                  e.currentTarget.style.borderColor = '#0b3161'
                }}
              >
                {/* Video Container Frame */}
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    paddingTop: '56.25%', // 16:9 Aspect Ratio
                    background: '#0b3161',
                    overflow: 'hidden',
                    cursor: 'pointer',
                  }}
                  onClick={() => togglePlay(vid.id)}
                >
                  <video
                    ref={(el) => (videoRefs.current[vid.id] = el)}
                    src={vid.src}
                    loop
                    muted
                    playsInline
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      background: '#0b3161',
                    }}
                    onEnded={() => setPlayingId(null)}
                  />

                  {/* Play/Pause Overlay Animation Button */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isPlaying ? '#0b3161' : '#0b3161',
                      transition: 'background 0.2s ease',
                    }}
                  >
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        backgroundColor: isPlaying ? '#ffffff' : 'var(--red)',
                        color: isPlaying ? 'var(--navy)' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 4px 16px #0b3161',
                        transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                        transform: isPlaying ? 'scale(0.85)' : 'scale(1)',
                      }}
                    >
                      {isPlaying ? <Pause size={22} /> : <Play size={22} style={{ marginLeft: '3px' }} />}
                    </div>
                  </div>

                  {/* Top Badge Tag */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      background: '#0b3161',
                      backdropFilter: 'blur(4px)',
                      color: '#ffffff',
                      padding: '4px 10px',
                      borderRadius: '4px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      border: '1px solid #ffffff',
                    }}
                  >
                    {vid.badge}
                  </div>
                </div>

                {/* Card Content & Details */}
                <div style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--red)', letterSpacing: '0.05em', display: 'block', marginBottom: '0.4rem' }}>
                      {vid.discipline}
                    </span>

                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--navy)', lineHeight: 1.35, margin: '0 0 0.6rem 0' }}>
                      {vid.title}
                    </h3>

                    <p style={{ fontSize: '0.88rem', color: 'var(--navy)', opacity: 0.85, lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>
                      {vid.desc}
                    </p>

                    {/* Specs Chip */}
                    <div style={{ background: '#ffffff', border: '1px solid #ffffff', borderRadius: '4px', padding: '0.5rem 0.75rem', marginBottom: '1.25rem' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--navy)', opacity: 0.75, textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '0.15rem' }}>
                        Governing Standard
                      </span>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--navy)' }}>
                        {vid.specs}
                      </strong>
                    </div>

                    {/* Deliverables */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1.5rem' }}>
                      {vid.deliverables.map((item, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: '0.73rem',
                            padding: '3px 9px',
                            borderRadius: '9999px',
                            background: '#ffffff',
                            border: '1px solid #0b3161',
                            color: 'var(--navy)',
                            fontWeight: 500,
                          }}
                        >
                          ✓ {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  <Link
                    to="/post-project"
                    className="emp-btn emp-btn-secondary emp-btn-md"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <span>Request Similar Simulation</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
