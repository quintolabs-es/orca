/** A forked chat's name. Forks are saved as "Fork - <source>", so the name carries the mark and
 *  nothing is added here; `narrowIcon` is kept for callers and has no effect. */
export function ForkMarkedName({
  name
}: {
  name: string
  narrowIcon?: boolean
}): React.JSX.Element {
  return <bdi>{name}</bdi>
}
