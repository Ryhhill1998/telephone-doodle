/**
 * Placeholder. The real create/join form, rejoin prompt and error states
 * arrive once `useGameSocket` exists (see docs/steps/step-08.md).
 */
export default function Home() {
  return (
    <section className="screen" style={{ paddingTop: 32, gap: 24 }}>
      <div className="logo">Telephone Doodle</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h1 className="h1 big">Draw it. Pass it. Guess it.</h1>
        <p className="sub">Pass the booklet around the family, one drawing and one guess at a time.</p>
      </div>
    </section>
  )
}
