import { useState } from 'react'

import { DrawingCanvas } from '../components/DrawingCanvas'
import { StrokeView } from '../components/StrokeView'
import type { Strokes } from '../game/types'

/** Dev-only page (see the `/sandbox` route in `App.tsx`) for trying the
 * drawing canvas without a running game. */
const Sandbox = () => {
  const [strokes, setStrokes] = useState<Strokes | null>(null)

  return (
    <section className="screen">
      <h1 className="h1">Canvas sandbox</h1>

      <p className="label">Editable</p>
      <DrawingCanvas onChange={setStrokes} />

      <p className="label">StrokeView (read-only render of the same drawing)</p>
      <StrokeView strokes={strokes} label="Sandbox preview" />

      {strokes && (
        <p className="hint">
          {strokes.ops.length} operation(s), {JSON.stringify(strokes).length} bytes serialised
        </p>
      )}
    </section>
  )
}

export default Sandbox
