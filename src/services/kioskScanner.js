export function stopCamera(stream) {
  stream?.getTracks().forEach(track => track.stop());
}

export function scanOnce(detector, video, onCode, onError) {
  let stopped = false;
  let timer;

  async function scan() {
    try {
      const results = video.readyState >= 2 ? await detector.detect(video) : [];
      if (stopped) return;
      const value = results.find(code => code.rawValue)?.rawValue;
      if (value) {
        stopped = true;
        onCode(value);
      } else {
        timer = setTimeout(scan, 180);
      }
    } catch {
      if (!stopped) onError();
    }
  }

  void scan();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

export function kioskError(error, recording = false) {
  if (error.status === 403) return { kind: 'error', message: 'You no longer have permission for this operation.' };
  if (error.status === 409 && /closed/i.test(error.message)) {
    return { kind: 'closed', message: 'This session is closed. Choose an open session.' };
  }
  if (error.status === 409 && /already/i.test(error.message)) {
    return { kind: 'duplicate', message: 'Attendance was already recorded.' };
  }
  if ([404, 410, 422].includes(error.status)) {
    return { kind: 'error', message: recording
      ? 'This confirmation is no longer valid. Verify attendance in the session before starting again.'
      : 'The credential could not be verified. Try another code or use manual attendance.' };
  }
  return { kind: 'error', message: recording
    ? 'Recording could not be confirmed. Check the session before trying again. A retry will not create a duplicate.'
    : 'The request failed. Check your connection and try again.' };
}
