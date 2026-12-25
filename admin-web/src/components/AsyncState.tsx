export type AsyncStateValue =
  | { kind: "loading"; message: string }
  | { kind: "empty"; message: string }
  | { kind: "offline"; message: string }
  | { kind: "error"; message: string };

type Props = { state: AsyncStateValue; onRetry: () => void };

export function AsyncState({ state, onRetry }: Props) {
  if (state.kind === "loading") return <p role="status">{state.message}</p>;
  if (state.kind === "empty")
    return <p className="state-message">{state.message}</p>;

  return (
    <div className="state-message" role="alert">
      <p>{state.message}</p>
      <button type="button" onClick={onRetry}>
        إعادة المحاولة
      </button>
    </div>
  );
}
