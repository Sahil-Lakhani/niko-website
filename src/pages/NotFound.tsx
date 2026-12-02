export function NotFound() {
  return (
    <div className="page empty">
      <p className="kicker">Nothing hangs here</p>
      <h1 className="empty__title">Wrong door</h1>
      <p className="empty__line"><em>This wall is bare. The prints are all back in the hall.</em></p>
      <a className="link-arrow" href="/">Back to the hall <span aria-hidden="true">→</span></a>
    </div>
  );
}
