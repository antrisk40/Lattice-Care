export function Message({ children, error = false }) {
  if (!children) return null;
  return <p className={`msg ${error ? 'msg-error' : 'msg-ok'}`}>{children}</p>;
}
