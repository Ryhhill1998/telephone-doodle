import { useNavigate } from 'react-router'

interface RemovedProps {
  code: string
}

const Removed = ({ code }: RemovedProps) => {
  const navigate = useNavigate()

  return (
    <section className="screen" style={{ paddingTop: 96, gap: 20 }}>
      <h1 className="h1">You were removed from the room</h1>
      <p className="sub">
        The host took you out of room {code}. If that was a mistake, ask them for the code and join again.
      </p>
      <div className="spacer" />
      <button type="button" className="btn" onClick={() => navigate('/')}>
        Back to home
      </button>
    </section>
  )
}

export default Removed
