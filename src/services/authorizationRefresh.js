export function serializeRefresh(load) {
  let pending = false;
  let queued = false;

  return async function refresh(force = false) {
    if (pending) {
      queued ||= force;
      return;
    }

    pending = true;
    try {
      await load(force);
    } finally {
      pending = false;
      if (queued) {
        queued = false;
        await refresh(true);
      }
    }
  };
}
