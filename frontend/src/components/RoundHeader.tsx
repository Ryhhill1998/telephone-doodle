interface RoundHeaderProps {
  /** 0-indexed, as the server counts it (see the product spec's `r = 0..N-1`). */
  round: number
  roundCount: number
  code: string
}

/** "Round N of M" + the room code + a segmented progress bar, shared by the
 * Word, Draw, Guess and Waiting screens. Displays 1-indexed; the current
 * round's segment counts as lit (matches `frontend/design/prototype.html`'s
 * `head()`). */
const RoundHeader = ({ round, roundCount, code }: RoundHeaderProps) => (
  <>
    <div className="row between">
      <span className="pill">
        Round {round + 1} of {roundCount}
      </span>
      <span className="code">{code}</span>
    </div>
    <div className="segs" aria-hidden="true">
      {Array.from({ length: roundCount }, (_, i) => (
        <i key={i} className={i < round + 1 ? 'on' : ''} />
      ))}
    </div>
  </>
)

export { RoundHeader }
export type { RoundHeaderProps }
