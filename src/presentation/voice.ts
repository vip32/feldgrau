/** @file Plays the chapter's local German speech clips independently of the mission clock and captions. */

import type { Cue } from '../content/voice'

/**
 * Create a muted, single-channel speech player. No audio resource loads until
 * the first audible cue. Browser playback failures leave the written cues usable.
 */
export function voice() {
  let player: HTMLAudioElement | undefined
  let muted = true
  let level = 1

  /** Stop the current line and cancel any pending media load. */
  function stop() {
    if (!player) return
    player.pause()
    player.removeAttribute('src')
    player.load()
  }

  /** Interrupt the previous line and play this cue from a nonnegative offset in real seconds. */
  function play(cue: Cue, offsetSeconds = 0) {
    if (muted || typeof Audio === 'undefined') return
    player ??= new Audio()
    player.volume = level
    player.src = new URL(`../voices/${cue}.mp3`, import.meta.url).href
    if (offsetSeconds > 0 && Number.isFinite(offsetSeconds)) player.currentTime = offsetSeconds
    // A skip, a blocked device or another line may interrupt an outstanding play request.
    void player.play().catch(() => {})
  }

  /** Muting cuts off speech immediately. Unmuting enables future lines without replaying old ones. */
  function mute(value: boolean) {
    muted = value
    if (muted) stop()
  }

  /** Set the current and future speech level from zero to one. Ignore non-finite inputs. */
  function volume(value: number) {
    if (!Number.isFinite(value)) return
    level = Math.max(0, Math.min(1, value))
    if (player) player.volume = level
  }

  return { play, stop, mute, volume }
}
