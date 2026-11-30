import { useParams } from 'react-router'

/**
 * Placeholder. The real phase-based rendering (lobby, round, reveal, ...)
 * arrives screen by screen across Steps 8-11.
 */
const Room = () => {
  const { code } = useParams<{ code: string }>()

  return (
    <section className="screen">
      <p>Room {code}</p>
    </section>
  )
}

export default Room
