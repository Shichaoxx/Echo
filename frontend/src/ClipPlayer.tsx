import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref as ReactRef } from 'react';
import type { Minutes, Ref } from './types';

export const formatTime = (seconds: number) => {
  const n = Math.floor(Math.max(0, seconds));
  const parts = [Math.floor(n / 60) % 60, n % 60].map((v) => String(v).padStart(2, '0'));
  if (n >= 3600) parts.unshift(String(Math.floor(n / 3600)));
  return parts.join(':');
};
export type Cue = Pick<Ref, 'start' | 'end' | 'playable'> & { label?: '章节回听' | '追问回听' };

type MediaSource = Pick<Minutes, 'media_url' | 'media_offset' | 'verified'>;
export type ClipPlayerHandle = { play: (cue: Cue) => void; close: () => void };

export function canPlayCue(source: MediaSource, cue: Cue) {
  return (
    !!source.media_url &&
    source.verified &&
    cue.playable &&
    cue.start >= source.media_offset &&
    cue.end > cue.start
  );
}

function playbackIssue(media: MediaError | null, reason?: Error) {
  if (reason?.name === 'NotAllowedError') return '浏览器已暂停音频。请点击播放继续回听。';
  if (media?.code === 3) return '浏览器无法解码这份音频，请检查媒体格式。';
  if (media?.code === 2) return '读取原声时连接中断。请重试，或在“转写与录音”中核对源文件。';
  return '原声无法加载：媒体格式可能不受支持，或源文件已经改变。仍可展开原文核对。';
}

export default function ClipPlayer({ ref, source }: { ref: ReactRef<ClipPlayerHandle>; source: MediaSource }) {
  const audio = useRef<HTMLAudioElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const sequence = useRef(0);
  const pendingSeek = useRef<number | null>(null);
  const [clip, setClip] = useState<Cue | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [playError, setPlayError] = useState('');
  const [mediaFailed, setMediaFailed] = useState(false);

  useLayoutEffect(() => {
    if (!playing && slider.current) slider.current.valueAsNumber = position;
  }, [clip, playing, position]);

  useEffect(() => {
    const node = audio.current;
    const input = slider.current;
    if (!playing || !clip || !node || !input) return;
    let frame = 0;
    let timer = 0;
    let stepMs = 0;
    // 半个物理像素以内的变化合并绘制。 Wait until the thumb has travelled half a device pixel.
    const size = new ResizeObserver(([entry]) => {
      const pixels = Math.max(1, entry.contentRect.width * window.devicePixelRatio);
      stepMs = 500 * (clip.end - clip.start) / pixels;
    });
    size.observe(input);
    const nextFrame = () => { frame = requestAnimationFrame(draw); };
    const draw = () => {
      if (node.paused) return;
      if (!node.seeking && pendingSeek.current === null) {
        const time = Math.min(clip.end, Math.max(clip.start, node.currentTime + source.media_offset));
        if (Math.abs(input.valueAsNumber - time) * 1000 >= stepMs) input.valueAsNumber = time;
      }
      if (stepMs > 32) timer = window.setTimeout(nextFrame, Math.min(stepMs, 250));
      else nextFrame();
    };
    nextFrame();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      size.disconnect();
    };
  }, [clip, playing, source.media_offset]);

  useLayoutEffect(() => {
    const node = audio.current;
    return () => {
      sequence.current++;
      node?.pause();
      if (node?.hasAttribute('src')) {
        node.removeAttribute('src');
        node.load();
      }
    };
  }, []);

  function close() {
    sequence.current++;
    pendingSeek.current = null;
    audio.current?.pause();
    setClip(null);
    setPlaying(false);
    setPlayError('');
  }

  function seek(node: HTMLAudioElement, position: number) {
    const target = Math.max(0, position - source.media_offset);
    setPosition(position);
    if (node.readyState < 1) pendingSeek.current = target;
    else {
      pendingSeek.current = null;
      node.currentTime = target;
    }
  }

  function play(cue: Cue, start = cue.start) {
    const node = audio.current;
    if (!node || !source.media_url || !canPlayCue(source, cue)) return;
    const request = ++sequence.current;
    setPlayError('');
    setMediaFailed(false);
    setClip(cue);
    if (node.getAttribute('src') !== source.media_url) node.src = source.media_url;
    else if (node.error) node.load();
    seek(node, start);
    // 在点击处理期间调用 play()，保留 WebKit 的用户激活状态。
    // Call play() during the click to preserve WebKit user activation.
    void node.play().catch((error: Error) => {
      if (request === sequence.current && error.name !== 'AbortError') {
        setPlaying(false);
        setPlayError(playbackIssue(node.error, error));
      }
    });
  }
  useImperativeHandle(ref, () => ({ play, close }));

  function tick() {
    const node = audio.current;
    if (!node || !clip || pendingSeek.current !== null || node.seeking) return;
    const here = source.media_offset + node.currentTime;
    if (here >= clip.end && !node.paused) node.pause();
    const next = Math.min(clip.end, Math.max(clip.start, here));
    // 窗口被遮挡时 WebKit 会暂停动画帧。 Media events also advance the thumb in occluded windows.
    if (slider.current) slider.current.valueAsNumber = next;
    setPosition(next);
  }

  return (
    <>
      <audio
        ref={audio}
        preload="none"
        onLoadedMetadata={(event) => {
          if (pendingSeek.current !== null) {
            event.currentTarget.currentTime = pendingSeek.current;
            pendingSeek.current = null;
          }
        }}
        onTimeUpdate={tick}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={(event) => {
          if (!event.currentTarget.error) return;
          setPlaying(false);
          setMediaFailed(true);
          setPlayError(playbackIssue(event.currentTarget.error));
        }}
      />
      {clip && (
        <footer className="ed-player echo-glass" aria-label={clip.label || '引文回听'}>
          <button
            className="ed-play echo-press"
            aria-label={playing ? '暂停回听' : mediaFailed ? '重试回听' : '继续回听'}
            disabled={!canPlayCue(source, clip)}
            onClick={() => {
              if (playing) audio.current?.pause();
              else play(clip, position >= clip.end ? clip.start : position);
            }}
          >
            {playing ? 'Ⅱ' : '▶'}
          </button>
          <span className="ed-player-label">{clip.label || '原声回听'}</span>
          <span className="ed-player-time">
            {formatTime(position)} / {formatTime(clip.end)}
          </span>
          <input
            ref={slider}
            type="range"
            aria-label={(clip.label || '引文') + '播放位置'}
            disabled={!canPlayCue(source, clip)}
            min={clip.start}
            max={clip.end}
            step={0.01}
            defaultValue={clip.start}
            onChange={(e) => {
              if (audio.current) seek(audio.current, Number(e.target.value));
            }}
          />
          <button className="ed-quiet echo-press" onClick={close}>
            收起
          </button>
          {playError && (
            <span role="status" className="ed-subtle">
              {playError}
            </span>
          )}
        </footer>
      )}
    </>
  );
}
