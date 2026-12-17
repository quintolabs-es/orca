/** A forked chat's name. Forks are saved as "Fork - <source>", so nothing is added here. */
export function MobileForkMarkedName({ name }: { name: string }): React.JSX.Element {
  return <>{name}</>
}
