export function mountCompilerSession(session, target) {
  session.activate();
  const release = () => { void session.dispose().catch(() => {}); };
  // A cached page retains drafts and pending requests until the browser restores it.
  const hide = event => { if (!event.persisted) release(); };
  target.addEventListener('pagehide', hide);
  return () => { target.removeEventListener('pagehide', hide); release(); };
}

export function createCompilerSession(removeSession) {
  let sessionId = '';
  let generation = 0;
  let mounted = false;
  const isCurrent = ticket => mounted && generation === ticket;
  const remove = async id => {
    try {
      await removeSession(id);
    } catch (error) {
      if (error?.status !== 404 && error?.status !== 410) throw error;
    }
  };
  const release = async () => {
    const previous = sessionId;
    const releasedAt = generation;
    sessionId = '';
    if (!previous) return;
    try {
      await remove(previous);
    } catch (error) {
      if (generation === releasedAt && !sessionId) sessionId = previous;
      throw error;
    }
  };
  return {
    activate() { mounted = true; },
    isCurrent,
    async begin() {
      const ticket = ++generation;
      await release();
      return ticket;
    },
    async accept(ticket, id) {
      if (!isCurrent(ticket)) {
        if (id) await remove(id);
        return false;
      }
      sessionId = id;
      return true;
    },
    async close() { generation++; await release(); },
    async dispose() { mounted = false; generation++; await release(); },
  };
}
