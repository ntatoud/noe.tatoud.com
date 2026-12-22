import { PixelIcon } from '@/components/pixel-icon'
import { FM } from '@/game/channels'

// The controls of the radio, laid on it by `game/radio.ts` once the camera is in front.
export function RadioTuner() {
  return (
    <section className="tuner" aria-label="Radio" data-slot="tuner" hidden>
      <div className="tuner-dial" data-slot="tuner-dial">
        <input
          type="range"
          min={FM.low}
          max={FM.high}
          step={0.2}
          aria-label="Frequency"
          data-slot="tuner-frequency"
        />
      </div>
      <div className="tuner-card" data-slot="tuner-card">
        <button
          type="button"
          className="hud-tool"
          aria-label="Sound"
          title="Sound"
          data-action="toggle-sound"
        >
          <PixelIcon name="mute" className="size-5 sound-off" />
          <PixelIcon name="sound" className="size-5 sound-on" />
        </button>
        <button
          type="button"
          className="hud-tool"
          aria-label="Previous channel"
          title="Previous channel"
          data-action="previous-channel"
        >
          <PixelIcon name="back" className="size-5" />
        </button>
        <p className="tuner-readout">
          <span>
            <b data-slot="tuner-digits" /> FM
          </span>
          <output data-slot="tuner-channel" />
        </p>
        <button
          type="button"
          className="hud-tool"
          aria-label="Next channel"
          title="Next channel"
          data-action="next-channel"
        >
          <PixelIcon name="forward" className="size-5" />
        </button>
        <button
          type="button"
          className="hud-tool"
          aria-label="Leave the radio"
          title="Leave the radio (Esc)"
          data-action="recenter"
        >
          <PixelIcon name="close" className="size-5" />
        </button>
      </div>
    </section>
  )
}
