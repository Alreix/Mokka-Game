const musicTracks = {
  intro: {
    bpm: 82,
    melody: [55, null, 62, 67, 71, null, 74, 79, 76, 74, 71, 67, 69, null, 74, 79],
    bass: [43, 50, 55, 50, 40, 47, 52, 47],
  },
  level1: {
    bpm: 116,
    melody: [76, 71, 74, 79, 76, 83, 79, 74, 71, 74, 79, 83, 81, 79, 74, 71],
    bass: [40, 47, 52, 47, 38, 45, 50, 45],
  },
  level2: {
    bpm: 126,
    melody: [72, 75, 79, 82, 84, 82, 79, 75, 70, 74, 77, 82, 80, 77, 74, 70],
    bass: [36, 43, 48, 43, 39, 46, 51, 46],
  },
  level3: {
    bpm: 84,
    melody: [74, null, 77, 81, null, 77, 74, null, 69, null, 72, 77, null, 72, 69, null],
    bass: [38, null, 45, null, 34, null, 41, null],
  },
  level4: {
    bpm: 132,
    melody: [73, 76, 80, 85, 83, 80, 76, 73, 68, 72, 75, 80, 78, 75, 72, 68],
    bass: [37, 44, 49, 44, 32, 39, 44, 39],
  },
  level5: {
    bpm: 98,
    melody: [71, 74, 78, 83, 82, 78, 74, 71, 66, 69, 73, 78, 76, 73, 69, 66],
    bass: [35, 42, 47, 42, 33, 40, 45, 40],
  },
  ending: {
    bpm: 72,
    melody: [72, null, 76, 79, null, 76, 74, null, 69, null, 72, 76, null, 72, 67, null],
    bass: [36, null, 43, null, 41, null, 48, null],
  },
  defeat: {
    bpm: 72,
    melody: [62, null, 58, 55, null, 58, 60, null, 62, null, 65, 63, null, 60, 58, null],
    bass: [38, null, 34, null, 36, null, 31, null],
  },
};

let musicTimer = null,
  musicTrackName = null,
  musicGain = null,
  musicGeneration = 0,
  audioWarningShown = false;

function getAudioContext() {
  if (audio) return audio;
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    if (!audioWarningShown) console.warn('Web Audio is unavailable; music and sound effects are disabled.');
    audioWarningShown = true;
    return null;
  }
  try {
    audio = new AudioContextConstructor();
    return audio;
  } catch (error) {
    if (!audioWarningShown) console.warn('Could not initialize Web Audio:', error);
    audioWarningShown = true;
    return null;
  }
}

function playSound(frequency = 440, duration = 0.12) {
  const context = getAudioContext();
  if (!context) return;
  const play = () => {
    let oscillator = context.createOscillator(),
      gainNode = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gainNode.gain.setValueAtTime(0.055, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  };
  if (context.state === 'suspended') context.resume().then(play, (error) => console.warn('Could not resume sound effects:', error));
  else play();
}

function stopMusic() {
  musicGeneration++;
  if (musicTimer !== null) window.clearInterval(musicTimer);
  musicTimer = null;
  musicTrackName = null;
  if (musicGain && audio) {
    musicGain.gain.cancelScheduledValues(audio.currentTime);
    musicGain.gain.setTargetAtTime(0, audio.currentTime, 0.04);
    musicGain = null;
  }
}

function suspendAudio() {
  const context = getAudioContext();
  if (!context || context.state === 'suspended') return;
  context.suspend().catch((error) => console.warn('Could not suspend audio:', error));
}

function resumeAudio() {
  const context = getAudioContext();
  if (!context || context.state === 'running') return;
  context.resume().catch((error) => console.warn('Could not resume audio:', error));
}

function playMusic(trackName) {
  const track = musicTracks[trackName];
  if (!track) {
    console.error(`Unknown music track: ${trackName}`);
    return;
  }
  if (musicTrackName === trackName) return;
  const context = getAudioContext();
  if (!context) return;
  stopMusic();
  musicTrackName = trackName;
  const generation = musicGeneration;
  const start = () => {
    if (generation !== musicGeneration) return;
    musicGain = context.createGain();
    musicGain.gain.value = 0.28;
    musicGain.connect(context.destination);
    const beatLength = 60 / track.bpm / 2;
    let step = 0,
      bassStep = 0,
      nextNoteTime = context.currentTime + 0.04;
    const scheduleTone = (note, time, duration, type, volume) => {
      if (note === null) return;
      const oscillator = context.createOscillator(),
        gainNode = context.createGain(),
        frequency = 440 * 2 ** ((note - 69) / 12);
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, time);
      gainNode.gain.setValueAtTime(0.001, time);
      gainNode.gain.linearRampToValueAtTime(volume, time + 0.018);
      gainNode.gain.setTargetAtTime(0.001, time + duration * 0.72, duration * 0.08);
      oscillator.connect(gainNode);
      gainNode.connect(musicGain);
      oscillator.start(time);
      oscillator.stop(time + duration);
    };
    const schedule = () => {
      while (nextNoteTime < context.currentTime + 0.12) {
        scheduleTone(track.melody[step], nextNoteTime, beatLength * 0.92, 'triangle', 0.15);
        if (step % 2 === 0) {
          scheduleTone(track.bass[bassStep], nextNoteTime, beatLength * 1.8, 'sine', 0.32);
          bassStep = (bassStep + 1) % track.bass.length;
        }
        step = (step + 1) % track.melody.length;
        nextNoteTime += beatLength;
      }
    };
    schedule();
    musicTimer = window.setInterval(schedule, 50);
  };
  if (context.state === 'suspended') context.resume().then(start, (error) => console.warn('Could not resume music:', error));
  else start();
}
